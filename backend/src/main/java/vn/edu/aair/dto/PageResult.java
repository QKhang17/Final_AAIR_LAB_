package vn.edu.aair.dto;

import java.util.List;
import java.util.Map;

/** A bounded API list response with stable page metadata. */
public record PageResult<T>(
        List<T> items,
        int page,
        int size,
        long totalItems,
        int totalPages,
        Map<String, Long> summary) {

    public static <T> PageResult<T> of(List<T> items, int page, int size, long totalItems) {
        int pages = totalItems == 0 ? 0 : (int) Math.ceil((double) totalItems / size);
        return new PageResult<>(List.copyOf(items), page, size, totalItems, pages, Map.of());
    }

    public static <T> PageResult<T> of(List<T> items, int page, int size, long totalItems,
                                      Map<String, Long> summary) {
        int pages = totalItems == 0 ? 0 : (int) Math.ceil((double) totalItems / size);
        return new PageResult<>(List.copyOf(items), page, size, totalItems, pages, Map.copyOf(summary));
    }
}
