package edu.portal.attendance.model;

import edu.portal.attendance.validation.InputValidator;
import java.time.LocalDate;

/**
 * Concrete attendance record representing standard classroom or laboratory sessions.
 */
public final class RegularAttendanceRecord extends AttendanceRecord {

    private final double weight;
    private final String sessionMode;

    public RegularAttendanceRecord(
            String studentId,
            String studentName,
            String department,
            String courseCode,
            LocalDate recordedDate,
            int attendedSessions,
            int totalSessions,
            double weight,
            String sessionMode
    ) {
        super(studentId, studentName, department, courseCode, recordedDate, attendedSessions, totalSessions);
        this.weight = InputValidator.requireWeight(weight, "regularWeight");
        this.sessionMode = InputValidator.requireCleanText(sessionMode, "sessionMode", InputValidator.MAX_DEPT_LENGTH);
    }

    public String getSessionMode() {
        return sessionMode;
    }

    @Override
    public String policyCode() {
        return "POL-REG";
    }

    @Override
    public String recordType() {
        return "Regular";
    }

    @Override
    public double creditWeight() {
        return weight;
    }

    @Override
    public String justificationNote() {
        return "Standard " + sessionMode + " attendance";
    }

    @Override
    public String policySummary() {
        return String.format("Standard session credited at %.2fx weight (%s).", weight, sessionMode);
    }
}
