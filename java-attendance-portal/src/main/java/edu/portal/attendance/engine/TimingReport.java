package edu.portal.attendance.engine;

/**
 * Measured execution durations captured via System.nanoTime() alongside configured budgets.
 */
public record TimingReport(
        long seedNanos,
        long evaluateNanos,
        long filterNanos,
        long seedBudgetMs,
        long evaluateBudgetMs,
        long filterBudgetMs
) {
    public double seedMs() {
        return seedNanos / 1_000_000.0;
    }

    public double evaluateMs() {
        return evaluateNanos / 1_000_000.0;
    }

    public double filterMs() {
        return filterNanos / 1_000_000.0;
    }

    public boolean seedWithinBudget() {
        return seedMs() <= seedBudgetMs;
    }

    public boolean evaluateWithinBudget() {
        return evaluateMs() <= evaluateBudgetMs;
    }

    public boolean filterWithinBudget() {
        return filterMs() <= filterBudgetMs;
    }

    public boolean allWithinBudget() {
        return seedWithinBudget() && evaluateWithinBudget() && filterWithinBudget();
    }
}
