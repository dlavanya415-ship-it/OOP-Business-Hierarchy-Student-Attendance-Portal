package edu.portal.attendance.exception;

/**
 * Unchecked domain exception representing an upfront validation or configuration failure.
 * Carries a stable, machine-readable error code and a sanitized user-facing message
 * so callers can respond cleanly without exposing stack traces or internal state.
 */
public final class AttendanceValidationException extends RuntimeException {

    private final String errorCode;

    public AttendanceValidationException(String errorCode, String safeMessage) {
        super(sanitizeMessage(safeMessage));
        this.errorCode = (errorCode == null || errorCode.isBlank()) ? "VALIDATION_ERROR" : errorCode;
    }

    public String getErrorCode() {
        return errorCode;
    }

    public String formatSafeError() {
        return "[" + errorCode + "] " + getMessage();
    }

    private static String sanitizeMessage(String message) {
        if (message == null || message.isBlank()) {
            return "The provided input failed validation.";
        }
        StringBuilder cleaned = new StringBuilder(message.length());
        for (int i = 0; i < message.length(); i++) {
            char ch = message.charAt(i);
            if ((ch >= 0x20 && ch != 0x7F) && !(ch >= 0x80 && ch <= 0x9F)) {
                cleaned.append(ch);
            }
        }
        String result = cleaned.toString().trim();
        return result.isEmpty() ? "The provided input failed validation." : result;
    }
}
