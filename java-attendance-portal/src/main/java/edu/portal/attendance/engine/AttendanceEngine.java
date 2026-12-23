package edu.portal.attendance.engine;

import edu.portal.attendance.config.AttendanceConfig;
import edu.portal.attendance.exception.AttendanceValidationException;
import edu.portal.attendance.model.AttendancePolicy;
import edu.portal.attendance.model.AttendanceRecord;
import edu.portal.attendance.model.MedicalLeaveRecord;
import edu.portal.attendance.model.OnDutyAttendanceRecord;
import edu.portal.attendance.model.RegularAttendanceRecord;
import edu.portal.attendance.validation.InputValidator;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.SplittableRandom;

/**
 * Core processing engine that seeds, polymorphically evaluates, filters, summarizes,
 * and paginates attendance records while recording System.nanoTime() timings against
 * configured performance budgets.
 */
public final class AttendanceEngine {

    private static final String[] FIRST_NAMES = {
            "Aarav", "Elena", "Marcus", "Priya", "Daniel", "Sofia", "Liam", "Nadia",
            "Rohan", "Hannah", "Julian", "Mei", "Kiran", "Claire", "Devon", "Talia",
            "Noah", "Ananya", "Lucas", "Farah", "Owen", "Keiko", "Mateo", "Zara"
    };

    private static final String[] LAST_NAMES = {
            "Sharma", "Kowalski", "Okafor", "Patel", "Rivera", "Bennett", "Nguyen", "Haddad",
            "Iyer", "Fischer", "Moreau", "Tanaka", "Nair", "Brooks", "Mensah", "Costa",
            "Lindqvist", "Verma", "Alvarez", "Rahman", "Carter", "Sato", "Reyes", "Malik"
    };

    private static final String[] DEPARTMENTS = {
            "Computer Science",
            "Electrical Engineering",
            "Mechanical Engineering",
            "Applied Mathematics",
            "Biomedical Systems",
            "Civil Infrastructure"
    };

    private static final String[][] COURSE_CODES = {
            {"CS-201", "CS-304", "CS-312", "CS-401"},
            {"EE-210", "EE-305", "EE-322", "EE-415"},
            {"ME-202", "ME-310", "ME-340", "ME-408"},
            {"AM-204", "AM-301", "AM-318", "AM-402"},
            {"BM-215", "BM-309", "BM-325", "BM-410"},
            {"CE-208", "CE-314", "CE-330", "CE-412"}
    };

    private static final String[] SESSION_MODES = {"Lecture", "Laboratory", "Seminar", "Workshop"};
    private static final String[] SPONSORS = {
            "Dr. R. Subramanian", "Prof. E. Halvorsen", "Dr. M. Al-Mansoor",
            "Prof. K. Takahashi", "Dr. L. Fernandez", "Prof. S. Bhattacharya"
    };

    private final AttendanceConfig config;

    public AttendanceEngine(AttendanceConfig config) {
        if (config == null) {
            throw new AttendanceValidationException("CONFIG_NULL", "AttendanceConfig must not be null.");
        }
        this.config = config;
    }

    public AttendanceConfig getConfig() {
        return config;
    }

    /**
     * Deterministically seeds the configured number of polymorphic AttendanceRecord instances.
     */
    public List<AttendanceRecord> seedRecords() {
        return seedRecords(config.getDatasetSize());
    }

    /**
     * Deterministically seeds a specific count of polymorphic AttendanceRecord instances.
     */
    public List<AttendanceRecord> seedRecords(int count) {
        if (count < 0 || count > 500_000) {
            throw new AttendanceValidationException(
                    "INVALID_DATASET_SIZE",
                    "Requested dataset size must be between 0 and 500000."
            );
        }
        List<AttendanceRecord> records = new ArrayList<>(count);
        SplittableRandom rng = new SplittableRandom(config.getRandomSeed());
        LocalDate baseDate = LocalDate.of(2026, 1, 12);

        for (int i = 0; i < count; i++) {
            int deptIdx = rng.nextInt(DEPARTMENTS.length);
            String dept = DEPARTMENTS[deptIdx];
            String course = COURSE_CODES[deptIdx][rng.nextInt(COURSE_CODES[deptIdx].length)];
            String studentId = String.format("STU-%06d", 100_000 + i);
            String studentName = FIRST_NAMES[rng.nextInt(FIRST_NAMES.length)]
                    + " " + LAST_NAMES[rng.nextInt(LAST_NAMES.length)];
            LocalDate date = baseDate.plusDays(rng.nextInt(120));
            int totalSessions = 30 + rng.nextInt(31);
            int attended = Math.min(totalSessions, (int) Math.round(totalSessions * (0.58 + rng.nextDouble() * 0.42)));

            int bucket = rng.nextInt(100);
            if (bucket < 72) {
                records.add(new RegularAttendanceRecord(
                        studentId,
                        studentName,
                        dept,
                        course,
                        date,
                        attended,
                        totalSessions,
                        config.getRegularWeight(),
                        SESSION_MODES[rng.nextInt(SESSION_MODES.length)]
                ));
            } else if (bucket < 88) {
                boolean verified = rng.nextInt(100) < 86;
                String certRef = String.format("MED-%05d", 10_000 + (i % 89_999));
                records.add(new MedicalLeaveRecord(
                        studentId,
                        studentName,
                        dept,
                        course,
                        date,
                        attended,
                        totalSessions,
                        config.getMedicalWeight(),
                        certRef,
                        verified
                ));
            } else {
                String eventCode = String.format("OD-2026-%04d", 1 + (i % 9999));
                String sponsor = SPONSORS[rng.nextInt(SPONSORS.length)];
                records.add(new OnDutyAttendanceRecord(
                        studentId,
                        studentName,
                        dept,
                        course,
                        date,
                        attended,
                        totalSessions,
                        config.getOnDutyWeight(),
                        eventCode,
                        sponsor
                ));
            }
        }
        return Collections.unmodifiableList(records);
    }

    /**
     * Polymorphically evaluates every record via the AttendancePolicy contract and summarizes results.
     */
    public AttendanceSummary evaluate(List<AttendanceRecord> records) {
        if (records == null) {
            throw new AttendanceValidationException("NULL_DATASET", "Dataset must not be null.");
        }
        if (records.isEmpty()) {
            return new AttendanceSummary(
                    0, 0, 0, 0, 0, 0,
                    0.0, 0.0, 0.0,
                    config.getMinThresholdPercent(),
                    Map.of(),
                    Map.of()
            );
        }

        double threshold = config.getMinThresholdPercent();
        int eligible = 0;
        int belowThreshold = 0;
        int regularCount = 0;
        int medicalCount = 0;
        int onDutyCount = 0;
        double sumPercent = 0.0;
        double minPercent = Double.MAX_VALUE;
        double maxPercent = Double.NEGATIVE_INFINITY;

        Map<String, Integer> deptTotals = new HashMap<>();
        Map<String, Integer> deptEligible = new HashMap<>();

        for (AttendanceRecord record : records) {
            if (record == null) {
                throw new AttendanceValidationException("NULL_RECORD", "Dataset must not contain null records.");
            }
            // Polymorphic dispatch through the AttendancePolicy interface
            AttendancePolicy policy = record;
            double effectivePct = policy.effectiveAttendancePercent();
            boolean isEligible = policy.meetsThreshold(threshold);

            sumPercent += effectivePct;
            if (effectivePct < minPercent) {
                minPercent = effectivePct;
            }
            if (effectivePct > maxPercent) {
                maxPercent = effectivePct;
            }

            if (isEligible) {
                eligible++;
            } else {
                belowThreshold++;
            }

            switch (record) {
                case RegularAttendanceRecord ignored -> regularCount++;
                case MedicalLeaveRecord ignored -> medicalCount++;
                case OnDutyAttendanceRecord ignored -> onDutyCount++;
                default -> throw new AttendanceValidationException(
                        "UNKNOWN_RECORD_TYPE", "Unsupported attendance record subtype.");
            }

            String dept = record.getDepartment();
            deptTotals.merge(dept, 1, Integer::sum);
            if (isEligible) {
                deptEligible.merge(dept, 1, Integer::sum);
            }
        }

        return new AttendanceSummary(
                records.size(),
                eligible,
                belowThreshold,
                regularCount,
                medicalCount,
                onDutyCount,
                sumPercent / records.size(),
                minPercent,
                maxPercent,
                threshold,
                deptTotals,
                deptEligible
        );
    }

    /**
     * Filters records with upfront query validation and range checks.
     */
    public List<AttendanceRecord> filter(List<AttendanceRecord> records, FilterCriteria criteria) {
        if (records == null) {
            throw new AttendanceValidationException("NULL_DATASET", "Dataset must not be null.");
        }
        if (criteria == null) {
            throw new AttendanceValidationException("NULL_CRITERIA", "Filter criteria must not be null.");
        }

        String validatedQuery = InputValidator.validateOptionalQuery(criteria.query(), config.getMaxQueryLength());
        String lowerQuery = validatedQuery == null ? null : validatedQuery.toLowerCase(Locale.ROOT);
        String requiredType = criteria.recordType();
        Boolean compliantOnly = criteria.compliantOnly();
        double minPercent = criteria.minPercent();
        double maxPercent = criteria.maxPercent();
        double threshold = config.getMinThresholdPercent();

        if (records.isEmpty()) {
            return List.of();
        }

        List<AttendanceRecord> matches = new ArrayList<>();
        for (AttendanceRecord record : records) {
            if (record == null) {
                throw new AttendanceValidationException("NULL_RECORD", "Dataset must not contain null records.");
            }
            if (requiredType != null && !record.recordType().equalsIgnoreCase(requiredType)) {
                continue;
            }
            double pct = record.effectiveAttendancePercent();
            if (pct < minPercent || pct > maxPercent) {
                continue;
            }
            if (compliantOnly != null) {
                boolean meets = record.meetsThreshold(threshold);
                if (meets != compliantOnly) {
                    continue;
                }
            }
            if (lowerQuery != null && !record.matchesQuery(lowerQuery)) {
                continue;
            }
            matches.add(record);
        }
        return Collections.unmodifiableList(matches);
    }

    /**
     * Convenience strict query filter that rejects null, blank, control-char, or oversized queries.
     */
    public List<AttendanceRecord> searchStrict(List<AttendanceRecord> records, String rawQuery) {
        String validQuery = InputValidator.validateStrictQuery(rawQuery, config.getMaxQueryLength());
        return filter(records, new FilterCriteria(validQuery, null, null, 0.0, 100.0));
    }

    /**
     * Paginates any list of items, clamping page >= 1 and 1 <= pageSize <= maxPageSize.
     */
    public <T> PageResult<T> paginate(List<T> items, int requestedPage, int requestedPageSize) {
        if (items == null) {
            throw new AttendanceValidationException("NULL_DATASET", "Items list must not be null.");
        }
        int clampedSize = InputValidator.clampPageSize(
                requestedPageSize,
                config.getDefaultPageSize(),
                config.getMaxPageSize()
        );
        boolean sizeClamped = clampedSize != requestedPageSize;

        int totalItems = items.size();
        if (totalItems == 0) {
            int clampedPage = InputValidator.clampPage(requestedPage);
            return new PageResult<>(List.of(), clampedPage, clampedSize, 0, 0, clampedPage != requestedPage, sizeClamped);
        }

        int totalPages = (totalItems + clampedSize - 1) / clampedSize;
        int clampedPage = Math.min(InputValidator.clampPage(requestedPage), totalPages);
        boolean pageClamped = clampedPage != requestedPage;

        int fromIndex = (clampedPage - 1) * clampedSize;
        int toIndex = Math.min(fromIndex + clampedSize, totalItems);
        return new PageResult<>(
                items.subList(fromIndex, toIndex),
                clampedPage,
                clampedSize,
                totalItems,
                totalPages,
                pageClamped,
                sizeClamped
        );
    }

    /**
     * Executes the full benchmark pipeline (seed -> evaluate -> filter -> paginate)
     * using System.nanoTime() and compares results against configured timing budgets.
     */
    public BenchmarkRun runBenchmark(String filterQuery, int page, int pageSize) {
        long t0 = System.nanoTime();
        List<AttendanceRecord> records = seedRecords();
        long seedNanos = System.nanoTime() - t0;

        long t1 = System.nanoTime();
        AttendanceSummary summary = evaluate(records);
        long evaluateNanos = System.nanoTime() - t1;

        FilterCriteria criteria = (filterQuery == null)
                ? FilterCriteria.all()
                : FilterCriteria.withStrictQuery(filterQuery, config.getMaxQueryLength());

        long t2 = System.nanoTime();
        List<AttendanceRecord> filtered = filter(records, criteria);
        long filterNanos = System.nanoTime() - t2;

        PageResult<AttendanceRecord> pageResult = paginate(filtered, page, pageSize);

        TimingReport timings = new TimingReport(
                seedNanos,
                evaluateNanos,
                filterNanos,
                config.getSeedBudgetMs(),
                config.getEvaluateBudgetMs(),
                config.getFilterBudgetMs()
        );
        return new BenchmarkRun(summary, pageResult, timings);
    }

    public record BenchmarkRun(
            AttendanceSummary summary,
            PageResult<AttendanceRecord> page,
            TimingReport timings
    ) {
    }
}
