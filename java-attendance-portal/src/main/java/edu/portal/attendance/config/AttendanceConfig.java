package edu.portal.attendance.config;

import edu.portal.attendance.exception.AttendanceValidationException;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.LinkOption;
import java.nio.file.Path;
import java.util.Properties;

/**
 * Immutable runtime configuration loaded safely from config/attendance.properties.
 * Guards against missing files, symbolic-link path tricks, unparseable numbers,
 * and out-of-range configuration values.
 */
public final class AttendanceConfig {

    public static final Path DEFAULT_CONFIG_PATH = Path.of("config", "attendance.properties");
    private static final long MAX_CONFIG_FILE_BYTES = 64L * 1024L;

    private final int datasetSize;
    private final long randomSeed;
    private final double minThresholdPercent;
    private final double regularWeight;
    private final double medicalWeight;
    private final double onDutyWeight;
    private final int defaultPageSize;
    private final int maxPageSize;
    private final int maxQueryLength;
    private final long seedBudgetMs;
    private final long evaluateBudgetMs;
    private final long filterBudgetMs;

    private AttendanceConfig(Builder builder) {
        this.datasetSize = requireIntRange(builder.datasetSize, 0, 500_000, "attendance.dataset.size");
        this.randomSeed = builder.randomSeed;
        this.minThresholdPercent = requireDoubleRange(builder.minThresholdPercent, 0.0, 100.0, "attendance.min.threshold.percent");
        this.regularWeight = requireDoubleRange(builder.regularWeight, 0.1, 1.5, "attendance.weight.regular");
        this.medicalWeight = requireDoubleRange(builder.medicalWeight, 0.05, 1.5, "attendance.weight.medical");
        this.onDutyWeight = requireDoubleRange(builder.onDutyWeight, 0.05, 1.5, "attendance.weight.on_duty");
        this.maxPageSize = requireIntRange(builder.maxPageSize, 1, 1_000, "attendance.pagination.max_page_size");
        this.defaultPageSize = requireIntRange(builder.defaultPageSize, 1, this.maxPageSize, "attendance.pagination.default_page_size");
        this.maxQueryLength = requireIntRange(builder.maxQueryLength, 4, 256, "attendance.validation.max_query_length");
        this.seedBudgetMs = requireLongRange(builder.seedBudgetMs, 1, 60_000, "attendance.budget.seed_ms");
        this.evaluateBudgetMs = requireLongRange(builder.evaluateBudgetMs, 1, 60_000, "attendance.budget.evaluate_ms");
        this.filterBudgetMs = requireLongRange(builder.filterBudgetMs, 1, 60_000, "attendance.budget.filter_ms");
    }

    public static AttendanceConfig loadDefault() {
        return load(DEFAULT_CONFIG_PATH);
    }

    /**
     * Safely loads properties from disk after checking regular-file status,
     * absence of symbolic links, and maximum file size.
     */
    public static AttendanceConfig load(Path path) {
        if (path == null) {
            throw new AttendanceValidationException("CONFIG_PATH_NULL", "Configuration file path must not be null.");
        }
        Path normalized = path.toAbsolutePath().normalize();
        if (!Files.exists(normalized, LinkOption.NOFOLLOW_LINKS)) {
            throw new AttendanceValidationException("CONFIG_MISSING", "Configuration file was not found.");
        }
        if (!Files.isRegularFile(normalized, LinkOption.NOFOLLOW_LINKS)) {
            throw new AttendanceValidationException("CONFIG_INVALID_TYPE", "Configuration path must reference a regular file.");
        }
        try {
            long size = Files.size(normalized);
            if (size <= 0 || size > MAX_CONFIG_FILE_BYTES) {
                throw new AttendanceValidationException("CONFIG_SIZE_INVALID", "Configuration file size is outside allowed bounds.");
            }
            Properties props = new Properties();
            try (InputStream in = Files.newInputStream(normalized, LinkOption.NOFOLLOW_LINKS)) {
                props.load(in);
            }
            return fromProperties(props);
        } catch (IOException e) {
            throw new AttendanceValidationException("CONFIG_READ_ERROR", "Unable to read configuration file safely.");
        }
    }

    public static AttendanceConfig fromProperties(Properties props) {
        if (props == null) {
            throw new AttendanceValidationException("CONFIG_NULL", "Properties object must not be null.");
        }
        return builder()
                .datasetSize(parseInt(props, "attendance.dataset.size"))
                .randomSeed(parseLong(props, "attendance.dataset.seed", 20260417L))
                .minThresholdPercent(parseDouble(props, "attendance.min.threshold.percent"))
                .regularWeight(parseDouble(props, "attendance.weight.regular", 1.00))
                .medicalWeight(parseDouble(props, "attendance.weight.medical"))
                .onDutyWeight(parseDouble(props, "attendance.weight.on_duty"))
                .defaultPageSize(parseInt(props, "attendance.pagination.default_page_size"))
                .maxPageSize(parseInt(props, "attendance.pagination.max_page_size"))
                .maxQueryLength(parseInt(props, "attendance.validation.max_query_length"))
                .seedBudgetMs(parseLong(props, "attendance.budget.seed_ms"))
                .evaluateBudgetMs(parseLong(props, "attendance.budget.evaluate_ms"))
                .filterBudgetMs(parseLong(props, "attendance.budget.filter_ms"))
                .build();
    }

    public static Builder builder() {
        return new Builder();
    }

    public int getDatasetSize() { return datasetSize; }
    public long getRandomSeed() { return randomSeed; }
    public double getMinThresholdPercent() { return minThresholdPercent; }
    public double getRegularWeight() { return regularWeight; }
    public double getMedicalWeight() { return medicalWeight; }
    public double getOnDutyWeight() { return onDutyWeight; }
    public int getDefaultPageSize() { return defaultPageSize; }
    public int getMaxPageSize() { return maxPageSize; }
    public int getMaxQueryLength() { return maxQueryLength; }
    public long getSeedBudgetMs() { return seedBudgetMs; }
    public long getEvaluateBudgetMs() { return evaluateBudgetMs; }
    public long getFilterBudgetMs() { return filterBudgetMs; }

    private static String requireKey(Properties props, String key) {
        String value = props.getProperty(key);
        if (value == null || value.isBlank()) {
            throw new AttendanceValidationException("CONFIG_KEY_MISSING", "Missing required configuration key: " + key);
        }
        return value.trim();
    }

    private static int parseInt(Properties props, String key) {
        String raw = requireKey(props, key);
        try {
            return Integer.parseInt(raw);
        } catch (NumberFormatException e) {
            throw new AttendanceValidationException("CONFIG_KEY_INVALID", "Configuration key must be an integer: " + key);
        }
    }

    private static long parseLong(Properties props, String key, long fallback) {
        String raw = props.getProperty(key);
        if (raw == null || raw.isBlank()) {
            return fallback;
        }
        try {
            return Long.parseLong(raw.trim());
        } catch (NumberFormatException e) {
            throw new AttendanceValidationException("CONFIG_KEY_INVALID", "Configuration key must be an integer: " + key);
        }
    }

    private static double parseDouble(Properties props, String key) {
        String raw = requireKey(props, key);
        try {
            return Double.parseDouble(raw);
        } catch (NumberFormatException e) {
            throw new AttendanceValidationException("CONFIG_KEY_INVALID", "Configuration key must be a decimal number: " + key);
        }
    }

    private static double parseDouble(Properties props, String key, double fallback) {
        String raw = props.getProperty(key);
        if (raw == null || raw.isBlank()) {
            return fallback;
        }
        try {
            return Double.parseDouble(raw.trim());
        } catch (NumberFormatException e) {
            throw new AttendanceValidationException("CONFIG_KEY_INVALID", "Configuration key must be a decimal number: " + key);
        }
    }

    private static int requireIntRange(int value, int min, int max, String key) {
        if (value < min || value > max) {
            throw new AttendanceValidationException(
                    "CONFIG_OUT_OF_RANGE",
                    key + " must be between " + min + " and " + max + "."
            );
        }
        return value;
    }

    private static long requireLongRange(long value, long min, long max, String key) {
        if (value < min || value > max) {
            throw new AttendanceValidationException(
                    "CONFIG_OUT_OF_RANGE",
                    key + " must be between " + min + " and " + max + "."
            );
        }
        return value;
    }

    private static double requireDoubleRange(double value, double min, double max, String key) {
        if (Double.isNaN(value) || Double.isInfinite(value) || value < min || value > max) {
            throw new AttendanceValidationException(
                    "CONFIG_OUT_OF_RANGE",
                    key + " must be between " + min + " and " + max + "."
            );
        }
        return value;
    }

    public static final class Builder {
        private int datasetSize = 45_000;
        private long randomSeed = 20260417L;
        private double minThresholdPercent = 75.0;
        private double regularWeight = 1.00;
        private double medicalWeight = 0.80;
        private double onDutyWeight = 1.00;
        private int defaultPageSize = 25;
        private int maxPageSize = 200;
        private int maxQueryLength = 80;
        private long seedBudgetMs = 500;
        private long evaluateBudgetMs = 250;
        private long filterBudgetMs = 250;

        public Builder datasetSize(int datasetSize) { this.datasetSize = datasetSize; return this; }
        public Builder randomSeed(long randomSeed) { this.randomSeed = randomSeed; return this; }
        public Builder minThresholdPercent(double minThresholdPercent) { this.minThresholdPercent = minThresholdPercent; return this; }
        public Builder regularWeight(double regularWeight) { this.regularWeight = regularWeight; return this; }
        public Builder medicalWeight(double medicalWeight) { this.medicalWeight = medicalWeight; return this; }
        public Builder onDutyWeight(double onDutyWeight) { this.onDutyWeight = onDutyWeight; return this; }
        public Builder defaultPageSize(int defaultPageSize) { this.defaultPageSize = defaultPageSize; return this; }
        public Builder maxPageSize(int maxPageSize) { this.maxPageSize = maxPageSize; return this; }
        public Builder maxQueryLength(int maxQueryLength) { this.maxQueryLength = maxQueryLength; return this; }
        public Builder seedBudgetMs(long seedBudgetMs) { this.seedBudgetMs = seedBudgetMs; return this; }
        public Builder evaluateBudgetMs(long evaluateBudgetMs) { this.evaluateBudgetMs = evaluateBudgetMs; return this; }
        public Builder filterBudgetMs(long filterBudgetMs) { this.filterBudgetMs = filterBudgetMs; return this; }

        public AttendanceConfig build() {
            return new AttendanceConfig(this);
        }
    }
}
