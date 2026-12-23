package edu.portal.attendance.model;

/**
 * Policy contract implemented by all attendance records.
 * Enables uniform polymorphic evaluation, weighting, and compliance checks
 * without callers inspecting concrete subclass types.
 */
public interface AttendancePolicy {

    /**
     * Stable identifier for the applied policy rule (e.g., POL-REG, POL-MED, POL-OD).
     */
    String policyCode();

    /**
     * Weight multiplier applied to attended sessions when computing effective credit.
     */
    double creditWeight();

    /**
     * Effective credited sessions after applying the policy weight and verification rules.
     */
    double effectiveAttendanceCredit();

    /**
     * Weighted attendance percentage in [0.0, 100.0].
     */
    double effectiveAttendancePercent();

    /**
     * Whether this record counts toward the minimum institutional compliance check.
     */
    boolean countsTowardCompliance();

    /**
     * Concise, human-readable explanation of the policy calculation.
     */
    String policySummary();

    /**
     * Default compliance helper comparing weighted attendance percentage against the configured threshold.
     */
    default boolean meetsThreshold(double minThresholdPercent) {
        return countsTowardCompliance() && effectiveAttendancePercent() >= minThresholdPercent;
    }
}
