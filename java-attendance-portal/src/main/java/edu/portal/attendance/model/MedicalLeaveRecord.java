package edu.portal.attendance.model;

import edu.portal.attendance.validation.InputValidator;
import java.time.LocalDate;

/**
 * Concrete attendance record for medical leave absences.
 * Verified certificates receive the configured medical weight multiplier;
 * unverified submissions do not count toward institutional compliance credit.
 */
public final class MedicalLeaveRecord extends AttendanceRecord {

    private final double medicalWeight;
    private final String certificateRef;
    private final boolean verifiedByClinic;

    public MedicalLeaveRecord(
            String studentId,
            String studentName,
            String department,
            String courseCode,
            LocalDate recordedDate,
            int attendedSessions,
            int totalSessions,
            double medicalWeight,
            String certificateRef,
            boolean verifiedByClinic
    ) {
        super(studentId, studentName, department, courseCode, recordedDate, attendedSessions, totalSessions);
        this.medicalWeight = InputValidator.requireWeight(medicalWeight, "medicalWeight");
        this.certificateRef = InputValidator.requireReferenceCode(certificateRef, "certificateRef");
        this.verifiedByClinic = verifiedByClinic;
    }

    public String getCertificateRef() {
        return certificateRef;
    }

    public boolean isVerifiedByClinic() {
        return verifiedByClinic;
    }

    @Override
    public String policyCode() {
        return verifiedByClinic ? "POL-MED" : "POL-MED-PEND";
    }

    @Override
    public String recordType() {
        return "Medical Leave";
    }

    @Override
    public double creditWeight() {
        return verifiedByClinic ? medicalWeight : 0.0;
    }

    @Override
    public boolean countsTowardCompliance() {
        return verifiedByClinic;
    }

    @Override
    public String justificationNote() {
        return "Medical ref " + certificateRef + (verifiedByClinic ? " (clinic verified)" : " (pending verification)");
    }

    @Override
    public String policySummary() {
        if (!verifiedByClinic) {
            return "Pending clinic verification; 0.00x credit applied until approved.";
        }
        return String.format("Clinic-verified medical leave credited at %.2fx weight (%s).", medicalWeight, certificateRef);
    }
}
