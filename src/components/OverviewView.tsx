import { useState, useEffect } from 'react';
import { RotateCcw, Play } from 'lucide-react';
import {
  AttendanceConfig,
  AttendanceSummary,
  DEFAULT_CONFIG,
  TimingReport,
  AttendanceValidationException,
  validateConfig,
} from '../portal/attendanceModel';

interface OverviewViewProps {
  config: AttendanceConfig;
  summary: AttendanceSummary;
  timings: TimingReport;
  onApplyConfig: (next: AttendanceConfig) => void;
  onRerun: () => void;
  onOpenRecords: (query?: string) => void;
}

export function OverviewView({
  config,
  summary,
  timings,
  onApplyConfig,
  onRerun,
  onOpenRecords,
}: OverviewViewProps) {
  const [draft, setDraft] = useState<AttendanceConfig>(config);
  const [configError, setConfigError] = useState<string | null>(null);

  useEffect(() => {
    setDraft(config);
  }, [config]);

  const handleField = (key: keyof AttendanceConfig, raw: string) => {
    const parsed = Number(raw);
    setDraft((prev) => ({ ...prev, [key]: Number.isNaN(parsed) ? 0 : parsed }));
    setConfigError(null);
  };

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const validated = validateConfig(draft);
      setConfigError(null);
      onApplyConfig(validated);
    } catch (err) {
      if (err instanceof AttendanceValidationException) {
        setConfigError(err.formatSafeError());
      } else {
        setConfigError('[CONFIG_ERROR] Invalid configuration values.');
      }
    }
  };

  const handleReset = () => {
    setDraft(DEFAULT_CONFIG);
    setConfigError(null);
    onApplyConfig(DEFAULT_CONFIG);
  };

  const total = summary.totalRecords || 1;
  const typeRows = [
    {
      label: 'Regular Attendance',
      code: 'POL-REG',
      weight: `${config.regularWeight.toFixed(2)}x`,
      count: summary.regularCount,
      pct: (summary.regularCount * 100) / total,
      color: 'bg-blue-700',
      query: 'POL-REG',
    },
    {
      label: 'Medical Leave (Clinic)',
      code: 'POL-MED',
      weight: `${config.medicalWeight.toFixed(2)}x`,
      count: summary.medicalCount - summary.medicalPendingCount,
      pct: ((summary.medicalCount - summary.medicalPendingCount) * 100) / total,
      color: 'bg-slate-600',
      query: 'POL-MED',
    },
    {
      label: 'Medical Leave (Pending)',
      code: 'POL-MED-PEND',
      weight: '0.00x',
      count: summary.medicalPendingCount,
      pct: (summary.medicalPendingCount * 100) / total,
      color: 'bg-amber-600',
      query: 'POL-MED-PEND',
    },
    {
      label: 'On Duty Representation',
      code: 'POL-OD',
      weight: `${config.onDutyWeight.toFixed(2)}x`,
      count: summary.onDutyCount,
      pct: (summary.onDutyCount * 100) / total,
      color: 'bg-emerald-700',
      query: 'POL-OD',
    },
  ];

  const timingRows = [
    { stage: 'Seed Dataset', actual: timings.seedMs, budget: timings.seedBudgetMs },
    { stage: 'Polymorphic Evaluation', actual: timings.evaluateMs, budget: timings.evaluateBudgetMs },
    { stage: 'Filter Scan', actual: timings.filterMs, budget: timings.filterBudgetMs },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Attendance Engine Overview
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Live browser mirror of the Java 21 OOP hierarchy over{' '}
            <span className="font-mono tabular-nums text-slate-900">
              {summary.totalRecords.toLocaleString()}
            </span>{' '}
            seeded records · Threshold{' '}
            <span className="font-mono tabular-nums text-slate-900">
              {summary.thresholdPercent.toFixed(1)}%
            </span>
            {' '}· Seed{' '}
            <span className="font-mono tabular-nums text-slate-900">{config.randomSeed}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={onRerun}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Play className="h-3.5 w-3.5" />
          Re-run Benchmark
        </button>
      </div>

      {/* Primary KPI Strip */}
      <div className="grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-slate-200 bg-slate-200 sm:grid-cols-2 xl:grid-cols-4">
        <div className="bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Total Records</div>
          <div className="mt-2 font-mono text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
            {summary.totalRecords.toLocaleString()}
          </div>
          <div className="mt-1 text-xs text-slate-500 tabular-nums">
            {summary.departments.length} departments · 3 concrete subclasses
          </div>
        </div>
        <div className="bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Compliance Eligible</div>
          <div className="mt-2 font-mono text-2xl font-semibold tracking-tight text-emerald-700 tabular-nums">
            {summary.eligibilityRatePercent.toFixed(2)}%
          </div>
          <div className="mt-1 text-xs text-slate-500 tabular-nums">
            {summary.eligibleCount.toLocaleString()} eligible · {summary.belowThresholdCount.toLocaleString()} below threshold
          </div>
        </div>
        <div className="bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Mean Weighted Attendance</div>
          <div className="mt-2 font-mono text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
            {summary.averageEffectivePercent.toFixed(2)}%
          </div>
          <div className="mt-1 text-xs text-slate-500 tabular-nums">
            Min {summary.minEffectivePercent.toFixed(1)}% · Max {summary.maxEffectivePercent.toFixed(1)}%
          </div>
        </div>
        <div className="bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Total Pipeline Time</div>
          <div className="mt-2 font-mono text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
            {(timings.seedMs + timings.evaluateMs + timings.filterMs).toFixed(1)} ms
          </div>
          <div className="mt-1 text-xs text-slate-500 tabular-nums">
            {timings.seedMs <= timings.seedBudgetMs &&
            timings.evaluateMs <= timings.evaluateBudgetMs &&
            timings.filterMs <= timings.filterBudgetMs
              ? 'All stages within budget'
              : 'One or more stages over budget'}
          </div>
        </div>
      </div>

      {/* Timings + Subclass Distribution */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-lg border border-slate-200 bg-white p-6">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-sm font-semibold text-slate-900">
              Measured Timings vs. Configured Budgets
            </h2>
            <span className="text-xs text-slate-500">performance.now()</span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Browser mirror timings for the active cohort. Java 21 enforces the same budgets via System.nanoTime() in CI.
          </p>
          <div className="mt-5 divide-y divide-slate-100">
            {timingRows.map((row) => {
              const within = row.actual <= row.budget;
              const widthPct = Math.min(100, Math.max(2, (row.actual / row.budget) * 100));
              return (
                <div key={row.stage} className="py-3.5 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">{row.stage}</span>
                    <span className="font-mono tabular-nums text-slate-600">
                      <span className="font-semibold text-slate-900">{row.actual.toFixed(1)} ms</span>
                      {' '}/ {row.budget} ms ·{' '}
                      <span className={within ? 'font-semibold text-emerald-700' : 'font-semibold text-red-700'}>
                        {within ? 'Pass' : 'Over'}
                      </span>
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-sm bg-slate-100">
                    <div
                      className={`h-full transition-all duration-200 ${within ? 'bg-blue-700' : 'bg-red-600'}`}
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-lg border border-slate-200 bg-white p-6">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-sm font-semibold text-slate-900">Polymorphic Record Distribution</h2>
            <span className="text-xs text-slate-500">Click row to filter</span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Seeded cohort split across AttendanceRecord subclasses and policy multipliers.
          </p>
          <div className="mt-5 divide-y divide-slate-100">
            {typeRows.map((row) => (
              <button
                key={row.code}
                type="button"
                onClick={() => onOpenRecords(row.query)}
                className="block w-full py-3 text-left transition-colors hover:bg-slate-50 first:pt-0 last:pb-0 cursor-pointer"
              >
                <div className="flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0 truncate">
                    <span className="font-medium text-slate-800">{row.label}</span>
                    <span className="ml-2 font-mono text-slate-500">{row.code}</span>
                  </div>
                  <span className="font-mono tabular-nums text-slate-600 whitespace-nowrap shrink-0">
                    {row.weight} · {row.count.toLocaleString()} ({row.pct.toFixed(1)}%)
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-sm bg-slate-100">
                  <div className={`h-full ${row.color}`} style={{ width: `${row.pct}%` }} />
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* Department Compliance + Properties Editor */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <section className="overflow-hidden rounded-lg border border-slate-200 bg-white xl:col-span-7">
          <div className="border-b border-slate-200 px-6 py-4">
            <h2 className="text-sm font-semibold text-slate-900">Department Compliance Breakdown</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Evaluated via AttendancePolicy.meetsThreshold({summary.thresholdPercent.toFixed(1)}%).
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-6 py-2.5 font-medium">Department</th>
                  <th className="px-4 py-2.5 text-right font-medium">Records</th>
                  <th className="px-4 py-2.5 text-right font-medium">Eligible</th>
                  <th className="px-4 py-2.5 text-right font-medium">Rate</th>
                  <th className="px-6 py-2.5 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {summary.departments.map((dept) => (
                  <tr key={dept.department} className="hover:bg-slate-50">
                    <td className="px-6 py-3 font-medium text-slate-900 whitespace-nowrap">
                      {dept.department}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-600">
                      {dept.total.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-600">
                      {dept.eligible.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums font-medium text-slate-900">
                      {dept.rate.toFixed(1)}%
                    </td>
                    <td className="px-6 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onOpenRecords(dept.department)}
                        className="font-medium text-blue-700 hover:underline whitespace-nowrap cursor-pointer"
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-lg border border-slate-200 bg-white p-6 xl:col-span-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">config/attendance.properties</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Adjust parameters to re-seed and re-evaluate the live dataset.
              </p>
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              Defaults
            </button>
          </div>

          <form onSubmit={handleApply} className="mt-5 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-xs">
                <span className="font-medium text-slate-600">Dataset Size</span>
                <input
                  type="number"
                  value={draft.datasetSize}
                  onChange={(e) => handleField('datasetSize', e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 font-mono text-xs tabular-nums text-slate-900 focus:border-blue-700 focus:outline-none"
                />
              </label>
              <label className="block text-xs">
                <span className="font-medium text-slate-600">Min Threshold (%)</span>
                <input
                  type="number"
                  step="0.5"
                  value={draft.minThresholdPercent}
                  onChange={(e) => handleField('minThresholdPercent', e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 font-mono text-xs tabular-nums text-slate-900 focus:border-blue-700 focus:outline-none"
                />
              </label>
              <label className="block text-xs">
                <span className="font-medium text-slate-600">Medical Weight</span>
                <input
                  type="number"
                  step="0.05"
                  value={draft.medicalWeight}
                  onChange={(e) => handleField('medicalWeight', e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 font-mono text-xs tabular-nums text-slate-900 focus:border-blue-700 focus:outline-none"
                />
              </label>
              <label className="block text-xs">
                <span className="font-medium text-slate-600">On-Duty Weight</span>
                <input
                  type="number"
                  step="0.05"
                  value={draft.onDutyWeight}
                  onChange={(e) => handleField('onDutyWeight', e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 font-mono text-xs tabular-nums text-slate-900 focus:border-blue-700 focus:outline-none"
                />
              </label>
              <label className="block text-xs">
                <span className="font-medium text-slate-600">Default / Max Page</span>
                <div className="mt-1 flex gap-2">
                  <input
                    type="number"
                    value={draft.defaultPageSize}
                    onChange={(e) => handleField('defaultPageSize', e.target.value)}
                    aria-label="Default page size"
                    className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 font-mono text-xs tabular-nums text-slate-900 focus:border-blue-700 focus:outline-none"
                  />
                  <input
                    type="number"
                    value={draft.maxPageSize}
                    onChange={(e) => handleField('maxPageSize', e.target.value)}
                    aria-label="Max page size"
                    className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 font-mono text-xs tabular-nums text-slate-900 focus:border-blue-700 focus:outline-none"
                  />
                </div>
              </label>
              <label className="block text-xs">
                <span className="font-medium text-slate-600">Max Query Length</span>
                <input
                  type="number"
                  value={draft.maxQueryLength}
                  onChange={(e) => handleField('maxQueryLength', e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 font-mono text-xs tabular-nums text-slate-900 focus:border-blue-700 focus:outline-none"
                />
              </label>
            </div>

            {configError && (
              <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 font-mono text-xs text-red-800">
                {configError}
              </div>
            )}

            <button
              type="submit"
              className="w-full rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 cursor-pointer"
            >
              Apply Configuration &amp; Re-evaluate
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
