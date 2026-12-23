package edu.portal.attendance;

import edu.portal.attendance.config.AttendanceConfig;
import edu.portal.attendance.engine.AttendanceEngine;
import edu.portal.attendance.engine.AttendanceSummary;
import edu.portal.attendance.engine.PageResult;
import edu.portal.attendance.engine.TimingReport;
import edu.portal.attendance.exception.AttendanceValidationException;
import edu.portal.attendance.model.AttendanceRecord;
import java.nio.file.Path;

/**
 * CLI entry point for the Student Attendance Portal.
 * Enforces clean error output with zero stack-trace leakage.
 */
public final class Main {

    private Main() {
    }

    public static void main(String[] args) {
        try {
            Path configPath = args.length >= 1
                    ? Path.of(args[0])
                    : AttendanceConfig.DEFAULT_CONFIG_PATH;
            String query = args.length >= 2 ? args[1] : null;
            int requestedPage = args.length >= 3 ? parseCliInt(args[2], "page") : 1;
            int requestedPageSize = args.length >= 4 ? parseCliInt(args[3], "pageSize") : 0;

            AttendanceConfig config = AttendanceConfig.load(configPath);
            AttendanceEngine engine = new AttendanceEngine(config);

            AttendanceEngine.BenchmarkRun run = engine.runBenchmark(query, requestedPage, requestedPageSize);
            printReport(run, query);

            if (!run.timings().allWithinBudget()) {
                System.err.println("[TIMING_BUDGET_EXCEEDED] One or more stages exceeded the configured budget.");
                System.exit(2);
            }
        } catch (AttendanceValidationException ex) {
            System.err.println(ex.formatSafeError());
            System.exit(1);
        } catch (Exception ex) {
            // Never emit raw stack traces or internal exception details to stdout/stderr.
            System.err.println("[UNEXPECTED_ERROR] Portal execution failed safely. Verify configuration and arguments.");
            System.exit(3);
        }
    }

    private static int parseCliInt(String raw, String name) {
        try {
            return Integer.parseInt(raw.trim());
        } catch (NumberFormatException e) {
            throw new AttendanceValidationException("INVALID_ARGUMENT", name + " must be a valid integer.");
        }
    }

    private static void printReport(AttendanceEngine.BenchmarkRun run, String query) {
        AttendanceSummary summary = run.summary();
        TimingReport timings = run.timings();
        PageResult<AttendanceRecord> page = run.page();

        System.out.println("Student Attendance Portal (Java 21)");
        System.out.println("------------------------------------------------------------");
        System.out.printf("Dataset Records : %,d%n", summary.totalRecords());
        System.out.printf("Threshold       : %.1f%%%n", summary.thresholdPercent());
        System.out.printf("Eligible        : %,d (%.2f%%)%n", summary.eligibleCount(), summary.eligibilityRatePercent());
        System.out.printf("Below Threshold : %,d%n", summary.belowThresholdCount());
        System.out.printf("Type Breakdown  : Regular=%,d | Medical=%,d | On-Duty=%,d%n",
                summary.regularCount(), summary.medicalCount(), summary.onDutyCount());
        System.out.printf("Effective Avg   : %.2f%% (min %.2f%% / max %.2f%%)%n",
                summary.averageEffectivePercent(), summary.minEffectivePercent(), summary.maxEffectivePercent());
        System.out.println("------------------------------------------------------------");
        System.out.printf("Seed Time       : %.2f ms (budget %d ms) [%s]%n",
                timings.seedMs(), timings.seedBudgetMs(), timings.seedWithinBudget() ? "PASS" : "OVER");
        System.out.printf("Evaluate Time   : %.2f ms (budget %d ms) [%s]%n",
                timings.evaluateMs(), timings.evaluateBudgetMs(), timings.evaluateWithinBudget() ? "PASS" : "OVER");
        System.out.printf("Filter Time     : %.2f ms (budget %d ms) [%s]%n",
                timings.filterMs(), timings.filterBudgetMs(), timings.filterWithinBudget() ? "PASS" : "OVER");
        System.out.println("------------------------------------------------------------");
        System.out.printf("Query           : %s%n", query == null ? "(all records)" : query);
        System.out.printf("Page            : %d / %d (size=%d, total matches=%,d)%n",
                page.page(), Math.max(1, page.totalPages()), page.pageSize(), page.totalItems());
        System.out.println();

        int previewCount = Math.min(5, page.items().size());
        for (int i = 0; i < previewCount; i++) {
            System.out.println("  " + page.items().get(i));
        }
    }
}
