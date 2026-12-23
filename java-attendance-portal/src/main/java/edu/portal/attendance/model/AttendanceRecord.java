package edu.portal.attendance.model;

import edu.portal.attendance.validation.InputValidator;
import java.time.LocalDate;
import java.util.Objects;

/**
 * Abstract immutable base class representing a student attendance record.
 * Enforces encapsulation invariants in the constructor, including null/blank checks,
 * session-bound validation, and C0/C1/DEL control-character stripping.
 */
public abstract class AttendanceRecord implements AttendancePolicy {

    private final String studentId;
    private final String studentName;
    private final String department;
    private final String courseCode;
    private final LocalDate recordedDate;
    private final int attendedSessions;
    private final int totalSessions;

    protected AttendanceRecord(
            String studentId,
            String studentName,
            String department,
            String courseCode,
            LocalDate recordedDate,
            int attendedSessions,
            int totalSessions
    ) {
        this.studentId = InputValidator.requireStudentId(studentId);
        this.studentName = InputValidator.requireCleanText(studentName, "studentName", InputValidator.MAX_NAME_LENGTH);
        this.department = InputValidator.requireCleanText(department, "department", InputValidator.MAX_DEPT_LENGTH);
        this.courseCode = InputValidator.requireCourseCode(courseCode);
        if (recordedDate == null) {
            throw new AttendanceValidationException(
                    "NULL_DATE", "recordedDate must not be null.");
        }
        InputValidator.requireSessionCounts(attendedSessions, totalSessions);
        this.recordedDate = recordedDate;
        this.attendedSessions = attendedSessions;
        this.totalSessions = totalSessions;
    }

    public final String getStudentId() {
        return studentId;
    }

    public final String getStudentName() {
        return studentName;
    }

    public final String getDepartment() {
        return department;
    }

    public final String getCourseCode() {
        return courseCode;
    }

    public final LocalDate getRecordedDate() {
        return recordedDate;
    }

    public final int getAttendedSessions() {
        return attendedSessions;
    }

    public final int getTotalSessions() {
        return totalSessions;
    }

    public final double rawAttendancePercent() {
        return (attendedSessions * 100.0) / totalSessions;
    }

    /**
     * Subclass category label (e.g., Regular, Medical Leave, On Duty).
     */
    public abstract String recordType();

    /**
     * Subclass-specific justification or supporting reference metadata.
     */
    public abstract String justificationNote();

    /**
     * Computes effective credited sessions capped at totalSessions.
     */
    @Override
    public double effectiveAttendanceCredit() {
        double rawWeighted = attendedSessions * creditWeight();
        return Math.min(totalSessions, Math.max(0.0, rawWeighted));
    }

    @Override
    public double effectiveAttendancePercent() {
        return (effectiveAttendanceCredit() * 100.0) / totalSessions;
    }

    @Override
    public boolean countsTowardCompliance() {
        return true;
    }

    /**
     * Checks whether a normalized lowercase query matches this record's searchable attributes.
     */
    public boolean matchesQuery(String lowerQuery) {
        return studentId.toLowerCase(java.util.Locale.ROOT).contains(lowerQuery)
                || studentName.toLowerCase(java.util.Locale.ROOT).contains(lowerQuery)
                || department.toLowerCase(java.util.Locale.ROOT).contains(lowerQuery)
                || courseCode.toLowerCase(java.util.Locale.ROOT).contains(lowerQuery)
                || recordType().toLowerCase(java.util.Locale.ROOT).contains(lowerQuery)
                || policyCode().toLowerCase(java.util.Locale.ROOT).contains(lowerQuery);
    }

    @Override
    public boolean equals(Object obj) {
        if (this == obj) {
            return true;
        }
        if (!(obj instanceof AttendanceRecord other)) {
            return false;
        }
        return attendedSessions == other.attendedSessions
                && totalSessions == other.totalSessions
                && studentId.equals(other.studentId)
                && courseCode.equals(other.courseCode)
                && recordedDate.equals(other.recordedDate)
                && recordType().equals(other.recordType());
    }

    @Override
    public int hashCode() {
        return Objects.hash(studentId, courseCode, recordedDate, recordType(), attendedSessions, totalSessions);
    }

    @Override
    public String toString() {
        return String.format(
                "%s[%s | %s | %s | %d/%d | %.1f%%]",
                recordType(), studentId, courseCode, policyCode(),
                attendedSessions, totalSessions, effectiveAttendancePercent()
        );
    }
}
