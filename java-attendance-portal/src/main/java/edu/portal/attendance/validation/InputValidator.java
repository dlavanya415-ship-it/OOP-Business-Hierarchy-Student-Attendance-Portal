package edu.portal.attendance.validation;

import edu.portal.attendance.exception.AttendanceValidationException;
import java.util.regex.Pattern;

/**
 * Centralized upfront input validation and control-character sanitization utility.
 * Strips ASCII C0 (0x00-0x1F), DEL (0x7F), and C1 (0x80-0x9F) control characters
 * before enforcing blank, length, and format invariants.
 */
public final class InputValidator {

    public static final int MAX_ID_LENGTH = 24;
    public static final int MAX_NAME_LENGTH = 80;
    public static final int MAX_COURSE_LENGTH = 16;
    public static final int MAX_DEPT_LENGTH = 32;
    public static final int MAX_REF_LENGTH = 40;
    public static final int MAX_NOTE_LENGTH = 160;

    private static final Pattern STUDENT_ID_PATTERN = Pattern.compile("^[A-Z0-9-]{4,24}$");
    private static final Pattern COURSE_CODE_PATTERN = Pattern.compile("^[A-Z]{2,6}-\\d{3}[A-Z]?$");
    private static final Pattern REFERENCE_PATTERN = Pattern.compile("^[A-Z0-9][A-Z0-9/_-]{2,39}$");

    private InputValidator() {
        // Utility class; prevent instantiation.
    }

    /**
     * Removes ASCII C0, DEL, and C1 control characters and normalizes outer whitespace.
     */
    public static String stripControlChars(String raw) {
        if (raw == null) {
            return null;
        }
        StringBuilder sb = new StringBuilder(raw.length());
        for (int i = 0; i < raw.length(); i++) {
            char ch = raw.charAt(i);
            if (ch < 0x20 || ch == 0x7F || (ch >= 0x80 && ch <= 0x9F)) {
                continue;
            }
            sb.append(ch);
        }
        return sb.toString().trim();
    }

    /**
     * Returns true if the string contains any C0, DEL, or C1 control character.
     */
    public static boolean containsControlChars(String raw) {
        if (raw == null) {
            return false;
        }
        for (int i = 0; i < raw.length(); i++) {
            char ch = raw.charAt(i);
            if (ch < 0x20 || ch == 0x7F || (ch >= 0x80 && ch <= 0x9F)) {
                return true;
            }
        }
        return false;
    }

    public static String requireCleanText(String raw, String fieldName, int maxLength) {
        if (raw == null) {
            throw new AttendanceValidationException("NULL_FIELD", fieldName + " must not be null.");
        }
        String cleaned = stripControlChars(raw);
        if (cleaned.isEmpty()) {
            throw new AttendanceValidationException("BLANK_FIELD", fieldName + " must not be blank.");
        }
        if (cleaned.length() > maxLength) {
            throw new AttendanceValidationException(
                    "LENGTH_EXCEEDED",
                    fieldName + " exceeds maximum length of " + maxLength + " characters."
            );
        }
        return cleaned;
    }

    public static String requireStudentId(String raw) {
        String cleaned = requireCleanText(raw, "studentId", MAX_ID_LENGTH).toUpperCase(java.util.Locale.ROOT);
        if (!STUDENT_ID_PATTERN.matcher(cleaned).matches()) {
            throw new AttendanceValidationException(
                    "INVALID_STUDENT_ID",
                    "studentId must contain 4-24 uppercase alphanumeric characters or hyphens."
            );
        }
        return cleaned;
    }

    public static String requireCourseCode(String raw) {
        String cleaned = requireCleanText(raw, "courseCode", MAX_COURSE_LENGTH).toUpperCase(java.util.Locale.ROOT);
        if (!COURSE_CODE_PATTERN.matcher(cleaned).matches()) {
            throw new AttendanceValidationException(
                    "INVALID_COURSE_CODE",
                    "courseCode must match format DEPT-101 (e.g., CS-201)."
            );
        }
        return cleaned;
    }

    public static String requireReferenceCode(String raw, String fieldName) {
        String cleaned = requireCleanText(raw, fieldName, MAX_REF_LENGTH).toUpperCase(java.util.Locale.ROOT);
        if (!REFERENCE_PATTERN.matcher(cleaned).matches()) {
            throw new AttendanceValidationException(
                    "INVALID_REFERENCE",
                    fieldName + " must be 3-40 uppercase alphanumeric characters with '-', '_', or '/'."
            );
        }
        return cleaned;
    }

    /**
     * Validates a search query strictly: rejects null, blank, control-character-injected,
     * and oversized inputs before any dataset scan occurs.
     */
    public static String validateStrictQuery(String rawQuery, int maxQueryLength) {
        if (rawQuery == null) {
            throw new AttendanceValidationException("NULL_QUERY", "Search query must not be null.");
        }
        if (containsControlChars(rawQuery)) {
            throw new AttendanceValidationException(
                    "CONTROL_CHAR_QUERY",
                    "Search query must not contain control characters."
            );
        }
        String trimmed = rawQuery.trim();
        if (trimmed.isEmpty()) {
            throw new AttendanceValidationException("BLANK_QUERY", "Search query must not be blank.");
        }
        if (trimmed.length() > maxQueryLength) {
            throw new AttendanceValidationException(
                    "OVERSIZED_QUERY",
                    "Search query exceeds maximum allowed length of " + maxQueryLength + " characters."
            );
        }
        return trimmed;
    }

    /**
     * Validates an optional filter query: null is permitted (meaning no text filter),
     * while blank-only strings, control characters, and oversized strings are rejected.
     */
    public static String validateOptionalQuery(String rawQuery, int maxQueryLength) {
        if (rawQuery == null) {
            return null;
        }
        return validateStrictQuery(rawQuery, maxQueryLength);
    }

    public static double requireWeight(double weight, String fieldName) {
        if (Double.isNaN(weight) || Double.isInfinite(weight) || weight <= 0.0 || weight > 1.5) {
            throw new AttendanceValidationException(
                    "INVALID_WEIGHT",
                    fieldName + " must be a finite value in (0.0, 1.5]."
            );
        }
        return weight;
    }

    public static double requirePercentRange(double value, String fieldName) {
        if (Double.isNaN(value) || Double.isInfinite(value) || value < 0.0 || value > 100.0) {
            throw new AttendanceValidationException(
                    "OUT_OF_RANGE",
                    fieldName + " must be between 0.0 and 100.0."
            );
        }
        return value;
    }

    public static void requireSessionCounts(int attendedSessions, int totalSessions) {
        if (totalSessions < 1 || totalSessions > 500) {
            throw new AttendanceValidationException(
                    "INVALID_TOTAL_SESSIONS",
                    "totalSessions must be between 1 and 500."
            );
        }
        if (attendedSessions < 0 || attendedSessions > totalSessions) {
            throw new AttendanceValidationException(
                    "INVALID_ATTENDED_SESSIONS",
                    "attendedSessions must be between 0 and totalSessions (" + totalSessions + ")."
            );
        }
    }

    public static int clampPage(int requestedPage) {
        return Math.max(1, requestedPage);
    }

    public static int clampPageSize(int requestedPageSize, int defaultPageSize, int maxPageSize) {
        if (requestedPageSize <= 0) {
            return defaultPageSize;
        }
        return Math.min(requestedPageSize, maxPageSize);
    }
}
