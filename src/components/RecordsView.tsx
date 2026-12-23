import { useMemo, useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import {
  AttendanceConfig,
  AttendanceEngine,
  AttendanceRecord,
  AttendanceValidationException,
  MedicalLeaveRecord,
  OnDutyAttendanceRecord,
  RecordCategory,
  RegularAttendanceRecord,
} from '../portal/attendanceModel';

interface RecordsViewProps {
  config: AttendanceConfig;
  records: AttendanceRecord[];
  initialQuery: string;
}

export function RecordsView({ config, records, initialQuery }: RecordsViewProps) {
  const [queryInput, setQueryInput] = useState(initialQuery);
  const [appliedQuery, setAppliedQuery] = useState<string | null>(
    initialQuery.trim() ? initialQuery.trim() : null,
  );
  const [recordType, setRecordType] = useState<RecordCategory | 'ALL'>('ALL');
  const [compliance, setCompliance] = useState<'ALL' | 'ELIGIBLE' | 'BELOW'>('ALL');
  const [minPct, setMinPct] = useState('0');
  const [maxPct, setMaxPct] = useState('100');
  const [pageInput, setPageInput] = useState('1');
  const [pageSizeInput, setPageSizeInput] = useState(String(config.defaultPageSize));
  const [validationError, setValidationError] = useState<string | null>(null);
  const [selectedRecord, setSelectedRecord] = useState<AttendanceRecord | null>(null);

  useEffect(() => {
    setQueryInput(initialQuery);
    setAppliedQuery(initialQuery.trim() ? initialQuery.trim() : null);
    setPageInput('1');
    setValidationError(null);
  }, [initialQuery]);

  const engine = useMemo(() => new AttendanceEngine(config), [config]);

  const filterResult = useMemo(() => {
    const start = performance.now();
    try {
      const matches = engine.filter(records, {
        query: appliedQuery,
        recordType: recordType === 'ALL' ? null : recordType,
        compliantOnly: compliance === 'ALL' ? null : compliance === 'ELIGIBLE',
        minPercent: Number(minPct),
        maxPercent: Number(maxPct),
      });
      return { matches, elapsedMs: performance.now() - start, error: null as string | null };
    } catch (err) {
      return {
        matches: [] as AttendanceRecord[],
        elapsedMs: performance.now() - start,
        error:
          err instanceof AttendanceValidationException
            ? err.formatSafeError()
            : '[VALIDATION_ERROR] Invalid filter parameters.',
      };
    }
  }, [engine, records, appliedQuery, recordType, compliance, minPct, maxPct]);

  const pageResult = useMemo(() => {
    const reqPage = Number.parseInt(pageInput, 10);
    const reqSize = Number.parseInt(pageSizeInput, 10);
    return engine.paginate(
      filterResult.matches,
      Number.isNaN(reqPage) ? 1 : reqPage,
      Number.isNaN(reqSize) ? 0 : reqSize,
    );
  }, [engine, filterResult.matches, pageInput, pageSizeInput]);

  const handleApplyQuery = (e: React.FormEvent) => {
    e.preventDefault();
    if (queryInput.length === 0) {
      setAppliedQuery(null);
      setValidationError(null);
      setPageInput('1');
      return;
    }
    try {
      // Trigger strict validation (blank-only, control chars, oversized length)
      engine.filter([], {
        query: queryInput,
        recordType: null,
        compliantOnly: null,
        minPercent: Number(minPct),
        maxPercent: Number(maxPct),
      });
      setAppliedQuery(queryInput);
      setValidationError(null);
      setPageInput('1');
    } catch (err) {
      if (err instanceof AttendanceValidationException) {
        setValidationError(err.formatSafeError());
      } else {
        setValidationError('[VALIDATION_ERROR] Invalid query.');
      }
    }
  };

  const injectTestQuery = (kind: 'oversized' | 'control' | 'blank' | 'clear') => {
    if (kind === 'clear') {
      setQueryInput('');
      setAppliedQuery(null);
      setValidationError(null);
      setMinPct('0');
      setMaxPct('100');
      setRecordType('ALL');
      setCompliance('ALL');
      setPageInput('1');
      setPageSizeInput(String(config.defaultPageSize));
      return;
    }
    const sample =
      kind === 'oversized'
        ? 'X'.repeat(config.maxQueryLength + 12)
        : kind === 'control'
          ? 'CS-201\u0007'
          : '     ';
    setQueryInput(sample);
    try {
      engine.filter([], {
        query: sample,
        recordType: null,
        compliantOnly: null,
        minPercent: 0,
        maxPercent: 100,
      });
    } catch (err) {
      if (err instanceof AttendanceValidationException) {
        setValidationError(err.formatSafeError());
      }
    }
  };

  const activeError = validationError ?? filterResult.error;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Records Explorer</h1>
          <p className="mt-1 text-sm text-slate-600">
            Paginated view over{' '}
            <span className="font-mono tabular-nums text-slate-900">
              {filterResult.matches.length.toLocaleString()}
            </span>{' '}
            matching records · Filter scan{' '}
            <span className="font-mono tabular-nums text-slate-900">
              {filterResult.elapsedMs.toFixed(1)} ms
            </span>{' '}
            · Max query {config.maxQueryLength} chars
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-slate-500">Test hygiene:</span>
          <button
            type="button"
            onClick={() => injectTestQuery('blank')}
            className="rounded border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
          >
            Blank Query
          </button>
          <button
            type="button"
            onClick={() => injectTestQuery('oversized')}
            className="rounded border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
          >
            Oversized Query
          </button>
          <button
            type="button"
            onClick={() => injectTestQuery('control')}
            className="rounded border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
          >
            Control Char
          </button>
          <button
            type="button"
            onClick={() => injectTestQuery('clear')}
            className="rounded border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-500 hover:text-slate-900 whitespace-nowrap cursor-pointer"
          >
            Reset
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <section className="rounded-lg border border-slate-200 bg-white p-4">
        <form onSubmit={handleApplyQuery} className="grid grid-cols-1 gap-3 lg:grid-cols-12">
          <div className="relative lg:col-span-5">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder="Search student ID, name, course, department, or policy code..."
              className="w-full rounded-md border border-slate-300 py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none"
            />
          </div>
          <select
            value={recordType}
            onChange={(e) => {
              setRecordType(e.target.value as RecordCategory | 'ALL');
              setPageInput('1');
            }}
            aria-label="Record type filter"
            className="rounded-md border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-800 focus:border-blue-700 focus:outline-none lg:col-span-2"
          >
            <option value="ALL">All Record Types</option>
            <option value="Regular">Regular</option>
            <option value="Medical Leave">Medical Leave</option>
            <option value="On Duty">On Duty</option>
          </select>
          <select
            value={compliance}
            onChange={(e) => {
              setCompliance(e.target.value as 'ALL' | 'ELIGIBLE' | 'BELOW');
              setPageInput('1');
            }}
            aria-label="Compliance filter"
            className="rounded-md border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-800 focus:border-blue-700 focus:outline-none lg:col-span-2"
          >
            <option value="ALL">All Statuses</option>
            <option value="ELIGIBLE">Eligible (≥{config.minThresholdPercent}%)</option>
            <option value="BELOW">Below Threshold</option>
          </select>
          <div className="flex items-center gap-1.5 lg:col-span-2">
            <input
              type="number"
              value={minPct}
              onChange={(e) => setMinPct(e.target.value)}
              aria-label="Minimum percentage"
              className="w-full rounded-md border border-slate-300 px-2 py-2 font-mono text-xs tabular-nums text-slate-900 focus:border-blue-700 focus:outline-none"
            />
            <span className="text-xs text-slate-400">–</span>
            <input
              type="number"
              value={maxPct}
              onChange={(e) => setMaxPct(e.target.value)}
              aria-label="Maximum percentage"
              className="w-full rounded-md border border-slate-300 px-2 py-2 font-mono text-xs tabular-nums text-slate-900 focus:border-blue-700 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-md bg-blue-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-800 whitespace-nowrap cursor-pointer lg:col-span-1"
          >
            Filter
          </button>
        </form>

        {activeError && (
          <div
            role="alert"
            className="mt-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 font-mono text-xs text-red-800"
          >
            {activeError}
          </div>
        )}
      </section>

      {/* Data Table */}
      <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-2.5 font-medium">Student ID</th>
                <th className="px-4 py-2.5 font-medium">Student Name</th>
                <th className="px-4 py-2.5 font-medium">Course</th>
                <th className="px-4 py-2.5 font-medium">Department</th>
                <th className="px-4 py-2.5 font-medium">Subclass / Policy</th>
                <th className="px-4 py-2.5 text-right font-medium">Sessions</th>
                <th className="px-4 py-2.5 text-right font-medium">Weight</th>
                <th className="px-4 py-2.5 text-right font-medium">Effective</th>
                <th className="px-4 py-2.5 font-medium">Compliance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pageResult.items.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-6 py-12 text-center">
                    <div className="text-sm font-medium text-slate-700">No matching records found</div>
                    <p className="mt-1 text-xs text-slate-500">
                      Adjust your search query, type filter, or attendance percentage range.
                    </p>
                  </td>
                </tr>
              ) : (
                pageResult.items.map((rec) => {
                  const pct = rec.effectiveAttendancePercent();
                  const meets = rec.meetsThreshold(config.minThresholdPercent);
                  return (
                    <tr
                      key={`${rec.studentId}-${rec.courseCode}-${rec.recordedDate}`}
                      onClick={() => setSelectedRecord(rec)}
                      className="cursor-pointer transition-colors hover:bg-slate-50"
                    >
                      <td className="px-4 py-2.5 font-mono text-slate-700 whitespace-nowrap">
                        {rec.studentId}
                      </td>
                      <td className="px-4 py-2.5 font-medium text-slate-900 whitespace-nowrap">
                        {rec.studentName}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-slate-700 whitespace-nowrap">
                        {rec.courseCode}
                      </td>
                      <td className="px-4 py-2.5 text-slate-600 whitespace-nowrap">
                        {rec.department}
                      </td>
                      <td className="px-4 py-2.5 text-slate-700 whitespace-nowrap">
                        {rec.recordType()}{' '}
                        <span className="font-mono text-slate-400">· {rec.policyCode()}</span>
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-600">
                        {rec.attendedSessions}/{rec.totalSessions}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-600">
                        {rec.creditWeight().toFixed(2)}x
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums font-medium text-slate-900">
                        {pct.toFixed(1)}%
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        <span
                          className={`font-medium ${
                            meets
                              ? 'text-emerald-700'
                              : !rec.countsTowardCompliance()
                                ? 'text-amber-700'
                                : 'text-red-700'
                          }`}
                        >
                          {meets
                            ? 'Eligible'
                            : !rec.countsTowardCompliance()
                              ? 'Pending Review'
                              : 'Below Threshold'}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer with Clamping Readout */}
        <div className="flex flex-col gap-3 border-t border-slate-200 bg-slate-50 px-4 py-3 text-xs sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3 text-slate-600">
            <span className="font-mono tabular-nums">
              Page {pageResult.page} of {Math.max(1, pageResult.totalPages)}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {pageResult.totalItems.toLocaleString()} total matches
            </span>
            {(pageResult.pageClamped || pageResult.pageSizeClamped) && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-amber-700">
                  Clamped:{' '}
                  {pageResult.pageClamped ? `page→${pageResult.page} ` : ''}
                  {pageResult.pageSizeClamped ? `pageSize→${pageResult.pageSize}` : ''}
                </span>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-1.5 text-slate-600">
              <span>Page</span>
              <input
                type="number"
                value={pageInput}
                onChange={(e) => setPageInput(e.target.value)}
                className="w-16 rounded border border-slate-300 bg-white px-2 py-1 font-mono text-xs tabular-nums text-slate-900"
              />
            </label>
            <label className="flex items-center gap-1.5 text-slate-600">
              <span>Size</span>
              <input
                type="number"
                value={pageSizeInput}
                onChange={(e) => setPageSizeInput(e.target.value)}
                className="w-16 rounded border border-slate-300 bg-white px-2 py-1 font-mono text-xs tabular-nums text-slate-900"
              />
            </label>
            <button
              type="button"
              disabled={pageResult.page <= 1}
              onClick={() => setPageInput(String(Math.max(1, pageResult.page - 1)))}
              aria-label="Previous page"
              className="inline-flex h-7 w-7 items-center justify-center rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              disabled={pageResult.page >= pageResult.totalPages}
              onClick={() => setPageInput(String(pageResult.page + 1))}
              aria-label="Next page"
              className="inline-flex h-7 w-7 items-center justify-center rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Detail Slide-over Drawer */}
      {selectedRecord && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-900/30"
          onClick={() => setSelectedRecord(null)}
        >
          <div
            className="h-full w-full max-w-md overflow-y-auto border-l border-slate-200 bg-white p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <div className="font-mono text-xs text-slate-500">
                  {selectedRecord.studentId} · {selectedRecord.policyCode()}
                </div>
                <h2 className="mt-1 text-lg font-semibold text-slate-900">
                  {selectedRecord.studentName}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                aria-label="Close details"
                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <dl className="mt-5 divide-y divide-slate-100 text-xs">
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-500">Concrete Subclass</dt>
                <dd className="font-mono text-slate-900">{selectedRecord.constructor.name}</dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-500">Department</dt>
                <dd className="font-medium text-slate-900">{selectedRecord.department}</dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-500">Course Code</dt>
                <dd className="font-mono text-slate-900">{selectedRecord.courseCode}</dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-500">Recorded Date</dt>
                <dd className="font-mono text-slate-900">{selectedRecord.recordedDate}</dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-500">Raw Attendance</dt>
                <dd className="font-mono tabular-nums text-slate-900">
                  {selectedRecord.attendedSessions} / {selectedRecord.totalSessions} (
                  {selectedRecord.rawAttendancePercent().toFixed(2)}%)
                </dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-500">Policy Credit Weight</dt>
                <dd className="font-mono tabular-nums text-slate-900">
                  {selectedRecord.creditWeight().toFixed(2)}x
                </dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-500">Effective Credit</dt>
                <dd className="font-mono tabular-nums text-slate-900">
                  {selectedRecord.effectiveAttendanceCredit().toFixed(2)} / {selectedRecord.totalSessions}
                </dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-500">Effective Percentage</dt>
                <dd className="font-mono tabular-nums font-semibold text-slate-900">
                  {selectedRecord.effectiveAttendancePercent().toFixed(2)}%
                </dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-500">Counts Toward Compliance</dt>
                <dd className="font-mono text-slate-900">
                  {String(selectedRecord.countsTowardCompliance())}
                </dd>
              </div>
              {selectedRecord instanceof RegularAttendanceRecord && (
                <div className="flex justify-between py-2.5">
                  <dt className="text-slate-500">Session Mode</dt>
                  <dd className="font-medium text-slate-900">{selectedRecord.sessionMode}</dd>
                </div>
              )}
              {selectedRecord instanceof MedicalLeaveRecord && (
                <>
                  <div className="flex justify-between py-2.5">
                    <dt className="text-slate-500">Certificate Reference</dt>
                    <dd className="font-mono text-slate-900">{selectedRecord.certificateRef}</dd>
                  </div>
                  <div className="flex justify-between py-2.5">
                    <dt className="text-slate-500">Clinic Verified</dt>
                    <dd className="font-medium text-slate-900">
                      {selectedRecord.verifiedByClinic ? 'Yes' : 'Pending'}
                    </dd>
                  </div>
                </>
              )}
              {selectedRecord instanceof OnDutyAttendanceRecord && (
                <>
                  <div className="flex justify-between py-2.5">
                    <dt className="text-slate-500">Event Code</dt>
                    <dd className="font-mono text-slate-900">{selectedRecord.eventCode}</dd>
                  </div>
                  <div className="flex justify-between py-2.5">
                    <dt className="text-slate-500">Faculty Sponsor</dt>
                    <dd className="font-medium text-slate-900">{selectedRecord.facultySponsor}</dd>
                  </div>
                </>
              )}
            </dl>

            <div className="mt-5 rounded-md border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700">
              <div className="font-semibold text-slate-900">Policy Evaluation</div>
              <p className="mt-1">{selectedRecord.policySummary()}</p>
              <p className="mt-1 text-slate-500">{selectedRecord.justificationNote()}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
