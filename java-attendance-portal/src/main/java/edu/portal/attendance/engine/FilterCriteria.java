package edu.portal.attendance.engine;

import edu.portal.attendance.exception.AttendanceValidationException;
import edu.portal.attendance.validation.InputValidator;

/**
 * Validated, immutable filter specification passed into AttendanceEngine.
 */
public record FilterCriteria(
        String query,
        String recordType,
        Boolean compliantOnly,
        double minPercent,
        double maxPercent
) {
    public FilterCriteria {
        InputValidator.requirePercentRange(minPercent, "minPercent");
        InputValidator.requirePercentRange(maxPercent, "maxPercent");
        if (minPercent > maxPercent) {
            throw new AttendanceValidationException(
                    "INVALID_PERCENT_RANGE",
                    "minPercent must be less than or equal to maxPercent."
            );
        }
        recordType = (recordType == null || recordType.isBlank())
                ? null
                : InputValidator.requireCleanText(recordType, "recordType", 32);
    }

    public static FilterCriteria all() {
        return new FilterCriteria(null, null, null, 0.0, 100.0);
    }

    public static FilterCriteria withStrictQuery(String query, int maxQueryLength) {
        String validated = InputValidator.validateStrictQuery(query, maxQueryLength);
        return new FilterCriteria(validated, null, null, 0.0, 100.0);
    }
}
