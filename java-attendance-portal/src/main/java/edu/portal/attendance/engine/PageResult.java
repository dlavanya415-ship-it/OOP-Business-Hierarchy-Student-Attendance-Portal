package edu.portal.attendance.engine;

import java.util.List;

/**
 * Immutable paginated slice with clamped pagination metadata.
 */
public record PageResult<T>(
        List<T> items,
        int page,
        int pageSize,
        int totalItems,
        int totalPages,
        boolean pageClamped,
        boolean pageSizeClamped
) {
    public PageResult {
        items = List.copyOf(items);
    }
}
