import { Play, CheckCircle2, XCircle } from 'lucide-react';
import { TestCaseResult } from '../portal/attendanceModel';

interface TestsViewProps {
  results: TestCaseResult[];
  onRerunTests: () => void;
}

export function TestsView({ results, onRerunTests }: TestsViewProps) {
  const passedCount = results.filter((r) => r.passed).length;
  const totalMs = results.reduce((acc, r) => acc + r.durationMs, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Edge-Case Test Suite
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Live browser execution of the 9 assertions mirrored in{' '}
            <span className="font-mono text-slate-900">AttendanceHierarchyTest.java</span> ·{' '}
            <span className="font-mono tabular-nums text-slate-900">
              {passedCount}/{results.length} passed
            </span>{' '}
            ·{' '}
            <span className="font-mono tabular-nums text-slate-900">{totalMs.toFixed(1)} ms</span>
          </p>
        </div>
        <button
          type="button"
          onClick={onRerunTests}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Play className="h-3.5 w-3.5" />
          Re-run All Tests
        </button>
      </div>

      <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
              <tr>
                <th className="px-5 py-2.5 font-medium">Result</th>
                <th className="px-4 py-2.5 font-medium">Test Case</th>
                <th className="px-4 py-2.5 font-medium">Category</th>
                <th className="px-4 py-2.5 font-medium">Verification Detail</th>
                <th className="px-5 py-2.5 text-right font-medium">Duration</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {results.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50">
                  <td className="px-5 py-3 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1.5 font-semibold ${
                        t.passed ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {t.passed ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5" />
                      )}
                      {t.passed ? 'Pass' : 'Fail'}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-900">{t.name}</td>
                  <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{t.category}</td>
                  <td className="px-4 py-3 font-mono text-[11px] text-slate-600">{t.detail}</td>
                  <td className="px-5 py-3 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                    {t.durationMs.toFixed(2)} ms
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-6">
        <h2 className="text-sm font-semibold text-slate-900">GitHub Actions &amp; Local Run</h2>
        <p className="mt-1 text-xs text-slate-600">
          Every push runs JUnit 5 tests, Maven packaging with strict{' '}
          <span className="font-mono">-Xlint:all -Werror</span>, and a CLI smoke check on JDK 21
          Temurin with Maven dependency caching.
        </p>
        <div className="mt-4 overflow-x-auto rounded-md border border-slate-200 bg-slate-950 p-4 font-mono text-xs text-slate-100">
          <div>cd java-attendance-portal</div>
          <div>chmod +x run.sh</div>
          <div>./run.sh config/attendance.properties &quot;Computer Science&quot; 1 25</div>
        </div>
      </section>
    </div>
  );
}
