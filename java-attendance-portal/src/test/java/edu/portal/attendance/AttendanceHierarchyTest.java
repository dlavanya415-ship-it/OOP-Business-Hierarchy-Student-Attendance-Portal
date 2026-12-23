package edu.portal.attendance;

import edu.portal.attendance.config.AttendanceConfig;
import edu.portal.attendance.engine.AttendanceEngine;
import edu.portal.attendance.engine.AttendanceSummary;
import edu.portal.attendance.engine.FilterCriteria;
import edu.portal.attendance.engine.PageResult;
import edu.portal.attendance.engine.TimingReport;
import edu.portal.attendance.exception.AttendanceValidationException;
import edu.portal.attendance.model.AttendancePolicy;
import edu.portal.attendance.model.AttendanceRecord;
import edu.portal.attendance.model.MedicalLeaveRecord;
import edu.portal.attendance.model.OnDutyAttendanceRecord;
import edu.portal.attendance.model.RegularAttendanceRecord;
import edu.portal.attendance.validation.InputValidator;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.util.List;
import java.util.Properties;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class AttendanceHierarchyTest {

    private static final LocalDate SAMPLE_DATE = LocalDate.of(2026, 3, 18);

    @Test
    @DisplayName("Polymorphic credit calculations apply subclass-specific policy weights")
    void polymorphicCreditCalculations() {
        AttendancePolicy regular = new RegularAttendanceRecord(
                "STU-100001", "Aarav Sharma", "Computer Science", "CS-201",
                SAMPLE_DATE, 36, 40, 1.00, "Lecture"
        );
        AttendancePolicy medicalVerified = new MedicalLeaveRecord(
                "STU-100002", "Elena Kowalski", "Computer Science", "CS-201",
                SAMPLE_DATE, 40, 40, 0.80, "MED-10421", true
        );
        AttendancePolicy medicalPending = new MedicalLeaveRecord(
                "STU-100003", "Marcus Okafor", "Applied Mathematics", "AM-204",
                SAMPLE_DATE, 40, 40, 0.80, "MED-10422", false
        );
        AttendancePolicy onDuty = new OnDutyAttendanceRecord(
                "STU-100004", "Priya Patel", "Electrical Engineering", "EE-305",
                SAMPLE_DATE, 32, 40, 1.00, "OD-2026-0042", "Dr. R. Subramanian"
        );

        assertEquals(36.0, regular.effectiveAttendanceCredit(), 1e-6);
        assertEquals(90.0, regular.effectiveAttendancePercent(), 1e-6);
        assertTrue(regular.meetsThreshold(75.0));

        assertEquals(32.0, medicalVerified.effectiveAttendanceCredit(), 1e-6);
        assertEquals(80.0, medicalVerified.effectiveAttendancePercent(), 1e-6);
        assertTrue(medicalVerified.meetsThreshold(75.0));
        assertFalse(medicalVerified.meetsThreshold(85.0));

        assertEquals(0.0, medicalPending.effectiveAttendanceCredit(), 1e-6);
        assertEquals(0.0, medicalPending.effectiveAttendancePercent(), 1e-6);
        assertFalse(medicalPending.countsTowardCompliance());
        assertFalse(medicalPending.meetsThreshold(0.0));

        assertEquals(32.0, onDuty.effectiveAttendanceCredit(), 1e-6);
        assertEquals(80.0, onDuty.effectiveAttendancePercent(), 1e-6);
        assertEquals("POL-OD", onDuty.policyCode());
    }

    @Test
    @DisplayName("Constructor strips C0, DEL, and C1 control characters safely")
    void constructorStripsControlCharacters() {
        RegularAttendanceRecord record = new RegularAttendanceRecord(
                "stu-100009\u0007\n",
                "Sofia\u0000 Bennett\u001B\u007F\u0085",
                "Applied\t Mathematics\r",
                "am-204\u000B",
                SAMPLE_DATE,
                30,
                40,
                1.00,
                "Lab\u0008oratory"
        );

        assertEquals("STU-100009", record.getStudentId());
        assertEquals("Sofia Bennett", record.getStudentName());
        assertEquals("Applied Mathematics", record.getDepartment());
        assertEquals("AM-204", record.getCourseCode());
        assertEquals("Laboratory", record.getSessionMode());
    }

    @Test
    @DisplayName("Invalid constructor inputs fail with clean AttendanceValidationException codes")
    void invalidConstructorInputsRejected() {
        AttendanceValidationException badId = assertThrows(
                AttendanceValidationException.class,
                () -> new RegularAttendanceRecord(
                        "X", "Elena", "CS", "CS-201", SAMPLE_DATE, 10, 20, 1.0, "Lecture")
        );
        assertEquals("INVALID_STUDENT_ID", badId.getErrorCode());

        AttendanceValidationException badSessions = assertThrows(
                AttendanceValidationException.class,
                () -> new RegularAttendanceRecord(
                        "STU-100010", "Elena", "CS", "CS-201", SAMPLE_DATE, 25, 20, 1.0, "Lecture")
        );
        assertEquals("INVALID_ATTENDED_SESSIONS", badSessions.getErrorCode());

        AttendanceValidationException badWeight = assertThrows(
                AttendanceValidationException.class,
                () -> new MedicalLeaveRecord(
                        "STU-100011", "Elena", "CS", "CS-201", SAMPLE_DATE, 15, 20, -0.5, "MED-1001", true)
        );
        assertEquals("INVALID_WEIGHT", badWeight.getErrorCode());

        AttendanceValidationException blankRef = assertThrows(
                AttendanceValidationException.class,
                () -> new OnDutyAttendanceRecord(
                        "STU-100012", "Elena", "CS", "CS-201", SAMPLE_DATE, 15, 20, 1.0, "   ", "Dr. A")
        );
        assertEquals("BLANK_FIELD", blankRef.getErrorCode());

        AttendanceValidationException nullDate = assertThrows(
                AttendanceValidationException.class,
                () -> new RegularAttendanceRecord(
                        "STU-100013", "Elena", "CS", "CS-201", null, 15, 20, 1.0, "Lecture")
        );
        assertEquals("NULL_DATE", nullDate.getErrorCode());
    }

    @Test
    @DisplayName("Empty dataset evaluates, filters, and paginates safely")
    void emptyDatasetHandledCleanly() {
        AttendanceConfig config = AttendanceConfig.loadDefault();
        AttendanceEngine engine = new AttendanceEngine(config);

        AttendanceSummary summary = engine.evaluate(List.of());
        assertEquals(0, summary.totalRecords());
        assertEquals(0, summary.eligibleCount());
        assertEquals(0.0, summary.averageEffectivePercent(), 1e-6);
        assertEquals(0.0, summary.eligibilityRatePercent(), 1e-6);

        List<AttendanceRecord> filtered = engine.filter(List.of(), FilterCriteria.all());
        assertTrue(filtered.isEmpty());

        PageResult<AttendanceRecord> page = engine.paginate(List.of(), 0, 5000);
        assertTrue(page.items().isEmpty());
        assertEquals(1, page.page());
        assertEquals(config.getMaxPageSize(), page.pageSize());
        assertTrue(page.pageClamped());
        assertTrue(page.pageSizeClamped());
    }

    @Test
    @DisplayName("Oversized, null, blank, and control-char queries are rejected upfront")
    void queryValidationRejectsInvalidInputs() {
        AttendanceConfig config = AttendanceConfig.loadDefault();
        AttendanceEngine engine = new AttendanceEngine(config);

        assertEquals("NULL_QUERY", assertThrows(
                AttendanceValidationException.class,
                () -> engine.searchStrict(List.of(), null)
        ).getErrorCode());

        assertEquals("BLANK_QUERY", assertThrows(
                AttendanceValidationException.class,
                () -> engine.searchStrict(List.of(), "   \t  ".replace("\t", " "))
        ).getErrorCode());

        assertEquals("CONTROL_CHAR_QUERY", assertThrows(
                AttendanceValidationException.class,
                () -> engine.searchStrict(List.of(), "CS-201\u0007")
        ).getErrorCode());

        String oversized = "A".repeat(config.getMaxQueryLength() + 1);
        assertEquals("OVERSIZED_QUERY", assertThrows(
                AttendanceValidationException.class,
                () -> engine.searchStrict(List.of(), oversized)
        ).getErrorCode());

        assertEquals("INVALID_PERCENT_RANGE", assertThrows(
                AttendanceValidationException.class,
                () -> new FilterCriteria(null, null, null, 90.0, 50.0)
        ).getErrorCode());
    }

    @Test
    @DisplayName("Pagination clamps negative, zero, and out-of-bounds values cleanly")
    void paginationClampingRules() {
        AttendanceConfig config = AttendanceConfig.loadDefault();
        AttendanceEngine engine = new AttendanceEngine(config);
        List<AttendanceRecord> sample = engine.seedRecords(55);

        PageResult<AttendanceRecord> negativePage = engine.paginate(sample, -4, 0);
        assertEquals(1, negativePage.page());
        assertEquals(config.getDefaultPageSize(), negativePage.pageSize());
        assertTrue(negativePage.pageClamped());
        assertTrue(negativePage.pageSizeClamped());

        PageResult<AttendanceRecord> beyondEnd = engine.paginate(sample, 999, 2000);
        assertEquals(1, beyondEnd.page());
        assertEquals(config.getMaxPageSize(), beyondEnd.pageSize());
        assertEquals(55, beyondEnd.items().size());
        assertTrue(beyondEnd.pageClamped());
        assertTrue(beyondEnd.pageSizeClamped());
    }

    @Test
    @DisplayName("Safe config loader validates bounds and rejects malformed properties")
    void safeConfigValidation(@TempDir Path tempDir) throws Exception {
        AttendanceConfig defaults = AttendanceConfig.loadDefault();
        assertEquals(45_000, defaults.getDatasetSize());
        assertEquals(75.0, defaults.getMinThresholdPercent(), 1e-6);
        assertEquals(0.80, defaults.getMedicalWeight(), 1e-6);
        assertEquals(1.00, defaults.getOnDutyWeight(), 1e-6);

        Path badFile = tempDir.resolve("bad.properties");
        Files.writeString(badFile, "attendance.dataset.size=9999999\n");
        assertThrows(AttendanceValidationException.class, () -> AttendanceConfig.load(badFile));

        Properties props = new Properties();
        props.setProperty("attendance.dataset.size", "100");
        props.setProperty("attendance.min.threshold.percent", "75.0");
        props.setProperty("attendance.weight.medical", "0.80");
        props.setProperty("attendance.weight.on_duty", "1.00");
        props.setProperty("attendance.pagination.default_page_size", "300");
        props.setProperty("attendance.pagination.max_page_size", "200");
        props.setProperty("attendance.validation.max_query_length", "80");
        props.setProperty("attendance.budget.seed_ms", "500");
        props.setProperty("attendance.budget.evaluate_ms", "250");
        props.setProperty("attendance.budget.filter_ms", "250");
        assertThrows(AttendanceValidationException.class, () -> AttendanceConfig.fromProperties(props));
    }

    @Test
    @DisplayName("45,000-record seed, evaluate, and filter complete within configured nanoTime budgets")
    void fullDatasetTimingBudgets() {
        AttendanceConfig config = AttendanceConfig.loadDefault();
        AttendanceEngine engine = new AttendanceEngine(config);

        // Warm up JIT minimally for representative timing accuracy
        AttendanceEngine warmup = new AttendanceEngine(
                AttendanceConfig.builder().datasetSize(500).build()
        );
        warmup.runBenchmark("CS-201", 1, 25);

        AttendanceEngine.BenchmarkRun run = engine.runBenchmark("Computer Science", 1, 25);
        TimingReport timings = run.timings();

        assertEquals(45_000, run.summary().totalRecords());
        assertEquals(
                45_000,
                run.summary().regularCount() + run.summary().medicalCount() + run.summary().onDutyCount()
        );
        assertEquals(45_000, run.summary().eligibleCount() + run.summary().belowThresholdCount());
        assertTrue(run.page().totalItems() > 0);

        assertTrue(
                timings.seedWithinBudget(),
                String.format("Seed took %.2f ms (budget %d ms)", timings.seedMs(), timings.seedBudgetMs())
        );
        assertTrue(
                timings.evaluateWithinBudget(),
                String.format("Evaluate took %.2f ms (budget %d ms)", timings.evaluateMs(), timings.evaluateBudgetMs())
        );
        assertTrue(
                timings.filterWithinBudget(),
                String.format("Filter took %.2f ms (budget %d ms)", timings.filterMs(), timings.filterBudgetMs())
        );
    }

    @Test
    @DisplayName("Exception formatting strips control chars and never leaks raw stack traces")
    void exceptionFormattingIsSafe() {
        AttendanceValidationException ex = new AttendanceValidationException(
                "TEST_ERR", "Unsafe\nmessage\u0007here"
        );
        assertEquals("[TEST_ERR] Unsafemessagehere", ex.formatSafeError());
        assertFalse(InputValidator.containsControlChars(ex.getMessage()));
    }
}
