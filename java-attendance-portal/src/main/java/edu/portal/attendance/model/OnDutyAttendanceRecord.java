package edu.portal.attendance.model;

import edu.portal.attendance.validation.InputValidator;
import java.time.LocalDate;

/**
 * Concrete attendance record for approved institutional on-duty representations
 * such as research symposia, academic competitions, or official field work.
 */
public final class OnDutyAttendanceRecord extends AttendanceRecord {

    private final double onDutyWeight;
    private final String eventCode;
    private final String facultySponsor;

    public OnDutyAttendanceRecord(
            String studentId,
            String studentName,
            String department,
            String courseCode,
            LocalDate recordedDate,
            int attendedSessions,
            int totalSessions,
            double onDutyWeight,
            String eventCode,
            String facultySponsor
    ) {
        super(studentId, studentName, department, courseCode, recordedDate, attendedSessions, totalSessions);
        this.onDutyWeight = InputValidator.requireWeight(onDutyWeight, "onDutyWeight");
        this.eventCode = InputValidator.requireReferenceCode(eventCode, "eventCode");
        this.facultySponsor = InputValidator.requireCleanText(facultySponsor, "facultySponsor", InputValidator.MAX_NAME_LENGTH);
    }

    public String getEventCode() {
        return eventCode;
    }

    public String getFacultySponsor() {
        return facultySponsor;
    }

    @Override
    public String policyCode() {
        return "POL-OD";
    }

    @Override
    public String recordType() {
        return "On Duty";
    }

    @Override
    public double creditWeight() {
        return onDutyWeight;
    }

    @Override
    public String justificationNote() {
        return "Event " + eventCode + " · Sponsor: " + facultySponsor;
    }

    @Override
    public String policySummary() {
        return String.format("Official on-duty credit at %.2fx weight (event %s).", onDutyWeight, eventCode);
    }
}
