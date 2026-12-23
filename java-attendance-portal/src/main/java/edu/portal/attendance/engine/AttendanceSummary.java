package edu.portal.attendance.engine;

import java.util.Map;

/**
 * Aggregated polymorphic evaluation summary across an attendance dataset.
 */
public record AttendanceSummary(
        int totalRecords,
        int eligibleCount,
        int belowThresholdCount,
        int regularCount,
        int medicalCount,
        int onDutyCount,
        double averageEffectivePercent,
        double minEffectivePercent,
        double maxEffectivePercent,
        double thresholdPercent,
        Map<String, Integer> departmentTotals,
        Map<String, Integer> departmentEligible
) {
    public AttendanceSummary {
        departmentTotals = Map.copyOf(departmentTotals);
        departmentEligible = Map.copyOf(departmentEligible);
    }

    public double eligibilityRatePercent() {
        return totalRecords == 0 ? 0.0 : (eligibleCount * 100.0) / totalRecords;
    }
}
