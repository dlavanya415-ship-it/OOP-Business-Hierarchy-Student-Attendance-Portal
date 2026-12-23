import { useState } from 'react';
import {
  AttendanceConfig,
  AttendancePolicy,
  AttendanceValidationException,
  MedicalLeaveRecord,
  OnDutyAttendanceRecord,
  RecordCategory,
  RegularAttendanceRecord,
} from '../portal/attendanceModel';

interface HierarchyViewProps {
  config: AttendanceConfig;
}

export function HierarchyView({ config }: HierarchyViewProps) {
  const [kind, setKind] = useState<RecordCategory>('Medical Leave');
  const [studentId, setStudentId] = useState('stu-104200');
  const [studentName, setStudentName] = useState('Sofia Bennett');
  const [department, setDepartment] = useState('Applied Mathematics');
  const [courseCode, setCourseCode] = useState('am-204');
  const [attended, setAttended] = useState('38');
  const [total, setTotal] = useState('40');
  const [sessionMode, setSessionMode] = useState('Laboratory');
  const [certRef, setCertRef] = useState('MED-10421');
  const [verified, setVerified] = useState(true);
  const [eventCode, setEventCode] = useState('OD-2026-0042');
  const [sponsor, setSponsor] = useState('Dr. R. Subramanian');

  let constructed: AttendancePolicy | null = null;
  let errorText: string | null = null;
  let sanitizedPreview: { id: string; name: string; dept: string; course: string; note: string } | null = null;

  try {
    const att = Number(attended);
    const tot = Number(total);
    if (kind === 'Regular') {
      const rec = new RegularAttendanceRecord(
        studentId,
        studentName,
        department,
        courseCode,
        '2026-03-18',
        att,
        tot,
        config.regularWeight,
        sessionMode,
      );
      constructed = rec;
      sanitizedPreview = {
        id: rec.studentId,
        name: rec.studentName,
        dept: rec.department,
        course: rec.courseCode,
        note: rec.justificationNote(),
      };
    } else if (kind === 'Medical Leave') {
      const rec = new MedicalLeaveRecord(
        studentId,
        studentName,
        department,
        courseCode,
        '2026-03-18',
        att,
        tot,
        config.medicalWeight,
        certRef,
        verified,
      );
      constructed = rec;
      sanitizedPreview = {
        id: rec.studentId,
        name: rec.studentName,
        dept: rec.department,
        course: rec.courseCode,
        note: rec.justificationNote(),
      };
    } else {
      const rec = new OnDutyAttendanceRecord(
        studentId,
        studentName,
        department,
        courseCode,
        '2026-03-18',
        att,
        tot,
        config.onDutyWeight,
        eventCode,
        sponsor,
      );
      constructed = rec;
      sanitizedPreview = {
        id: rec.studentId,
        name: rec.studentName,
        dept: rec.department,
        course: rec.courseCode,
        note: rec.justificationNote(),
      };
    }
  } catch (err) {
    errorText =
      err instanceof AttendanceValidationException
        ? err.formatSafeError()
        : '[VALIDATION_ERROR] Unable to construct record.';
  }

  const injectSample = (preset: 'clean' | 'control' | 'overflow') => {
    if (preset === 'clean') {
      setKind('Medical Leave');
      setStudentId('STU-104200');
      setStudentName('Sofia Bennett');
      setDepartment('Applied Mathematics');
      setCourseCode('AM-204');
      setAttended('38');
      setTotal('40');
      setCertRef('MED-10421');
      setVerified(true);
    } else if (preset === 'control') {
      setKind('Regular');
      setStudentId('stu-100009\u0007');
      setStudentName('Sofia\u0000 Bennett\u001b\u007f');
      setDepartment('Applied\t Mathematics');
      setCourseCode('am-204\u000b');
      setSessionMode('Lab\u0008oratory');
      setAttended('34');
      setTotal('40');
    } else {
      setKind('Regular');
      setStudentId('STU-100010');
      setAttended('45');
      setTotal('40');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          OOP Hierarchy &amp; Policy Sandbox
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Encapsulation, inheritance, interface segregation, and polymorphic credit calculation
          across all concrete subclasses.
        </p>
      </div>

      {/* Clean Architectural Diagram */}
      <section className="rounded-lg border border-slate-200 bg-white p-6">
        <h2 className="text-sm font-semibold text-slate-900">Class Hierarchy Diagram</h2>
        <div className="mt-5 flex flex-col items-center">
          <div className="w-full max-w-md rounded-md border border-blue-200 bg-blue-50/50 p-4 text-xs">
            <div className="font-mono text-[11px] text-blue-700">&lt;&lt;interface&gt;&gt;</div>
            <div className="mt-0.5 font-mono text-sm font-semibold text-slate-900">
              AttendancePolicy
            </div>
            <div className="mt-2 space-y-0.5 font-mono text-[11px] text-slate-600">
              <div>+ policyCode(): String</div>
              <div>+ creditWeight(): double</div>
              <div>+ effectiveAttendanceCredit(): double</div>
              <div>+ effectiveAttendancePercent(): double</div>
              <div>+ countsTowardCompliance(): boolean</div>
              <div>+ default meetsThreshold(double): boolean</div>
            </div>
          </div>

          <div className="h-6 w-px bg-slate-300" />
          <div className="text-[11px] font-medium text-slate-500">implements</div>
          <div className="h-4 w-px bg-slate-300" />

          <div className="w-full max-w-lg rounded-md border border-slate-300 bg-slate-50 p-4 text-xs">
            <div className="font-mono text-[11px] text-slate-500">&lt;&lt;abstract class&gt;&gt;</div>
            <div className="mt-0.5 font-mono text-sm font-semibold text-slate-900">
              AttendanceRecord
            </div>
            <div className="mt-2 grid grid-cols-1 gap-x-4 gap-y-0.5 font-mono text-[11px] text-slate-600 sm:grid-cols-2">
              <div>- studentId: String</div>
              <div>- recordedDate: LocalDate</div>
              <div>- studentName: String</div>
              <div>- attendedSessions: int</div>
              <div>- department: String</div>
              <div>- totalSessions: int</div>
              <div>- courseCode: String</div>
              <div>+ abstract recordType(): String</div>
            </div>
          </div>

          <div className="h-6 w-px bg-slate-300" />
          <div className="hidden h-px w-full max-w-3xl bg-slate-300 md:block" />

          <div className="mt-4 grid w-full grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-md border border-slate-200 bg-white p-4 text-xs">
              <div className="font-mono text-[11px] text-slate-500">final class · POL-REG</div>
              <div className="mt-0.5 font-mono text-sm font-semibold text-slate-900">
                RegularAttendanceRecord
              </div>
              <div className="mt-2 space-y-0.5 font-mono text-[11px] text-slate-600">
                <div>- weight: double ({config.regularWeight.toFixed(2)}x)</div>
                <div>- sessionMode: String</div>
              </div>
            </div>

            <div className="rounded-md border border-slate-200 bg-white p-4 text-xs">
              <div className="font-mono text-[11px] text-slate-500">final class · POL-MED</div>
              <div className="mt-0.5 font-mono text-sm font-semibold text-slate-900">
                MedicalLeaveRecord
              </div>
              <div className="mt-2 space-y-0.5 font-mono text-[11px] text-slate-600">
                <div>- medicalWeight: double ({config.medicalWeight.toFixed(2)}x)</div>
                <div>- certificateRef: String</div>
                <div>- verifiedByClinic: boolean</div>
              </div>
            </div>

            <div className="rounded-md border border-slate-200 bg-white p-4 text-xs">
              <div className="font-mono text-[11px] text-slate-500">final class · POL-OD</div>
              <div className="mt-0.5 font-mono text-sm font-semibold text-slate-900">
                OnDutyAttendanceRecord
              </div>
              <div className="mt-2 space-y-0.5 font-mono text-[11px] text-slate-600">
                <div>- onDutyWeight: double ({config.onDutyWeight.toFixed(2)}x)</div>
                <div>- eventCode: String</div>
                <div>- facultySponsor: String</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Constructor Sandbox */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-lg border border-slate-200 bg-white p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900">
              Constructor Validation &amp; Control-Character Sandbox
            </h2>
            <div className="flex flex-wrap gap-1.5 text-xs">
              <button
                type="button"
                onClick={() => injectSample('clean')}
                className="rounded border border-slate-200 px-2.5 py-1 font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Valid Sample
              </button>
              <button
                type="button"
                onClick={() => injectSample('control')}
                className="rounded border border-slate-200 px-2.5 py-1 font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Inject Control Chars
              </button>
              <button
                type="button"
                onClick={() => injectSample('overflow')}
                className="rounded border border-slate-200 px-2.5 py-1 font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Session Overflow
              </button>
            </div>
          </div>

          <div className="mt-4 flex gap-1 rounded-md bg-slate-100 p-1 text-xs">
            {(['Regular', 'Medical Leave', 'On Duty'] as RecordCategory[]).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setKind(option)}
                className={`flex-1 rounded px-3 py-1.5 font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  kind === option
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {option}
              </button>
            ))}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="text-xs">
              <span className="font-medium text-slate-600">Student ID</span>
              <input
                type="text"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-blue-700 focus:outline-none"
              />
            </label>
            <label className="text-xs">
              <span className="font-medium text-slate-600">Course Code</span>
              <input
                type="text"
                value={courseCode}
                onChange={(e) => setCourseCode(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-blue-700 focus:outline-none"
              />
            </label>
            <label className="text-xs">
              <span className="font-medium text-slate-600">Student Name</span>
              <input
                type="text"
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-700 focus:outline-none"
              />
            </label>
            <label className="text-xs">
              <span className="font-medium text-slate-600">Department</span>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-700 focus:outline-none"
              />
            </label>
            <label className="text-xs">
              <span className="font-medium text-slate-600">Attended Sessions</span>
              <input
                type="number"
                value={attended}
                onChange={(e) => setAttended(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 font-mono text-xs tabular-nums text-slate-900 focus:border-blue-700 focus:outline-none"
              />
            </label>
            <label className="text-xs">
              <span className="font-medium text-slate-600">Total Sessions</span>
              <input
                type="number"
                value={total}
                onChange={(e) => setTotal(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 font-mono text-xs tabular-nums text-slate-900 focus:border-blue-700 focus:outline-none"
              />
            </label>

            {kind === 'Regular' && (
              <label className="text-xs sm:col-span-2">
                <span className="font-medium text-slate-600">Session Mode</span>
                <input
                  type="text"
                  value={sessionMode}
                  onChange={(e) => setSessionMode(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-700 focus:outline-none"
                />
              </label>
            )}

            {kind === 'Medical Leave' && (
              <>
                <label className="text-xs">
                  <span className="font-medium text-slate-600">Certificate Reference</span>
                  <input
                    type="text"
                    value={certRef}
                    onChange={(e) => setCertRef(e.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-blue-700 focus:outline-none"
                  />
                </label>
                <label className="flex items-center gap-2 pt-5 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={verified}
                    onChange={(e) => setVerified(e.target.checked)}
                    className="h-4 w-4 accent-blue-700"
                  />
                  Verified by Campus Clinic
                </label>
              </>
            )}

            {kind === 'On Duty' && (
              <>
                <label className="text-xs">
                  <span className="font-medium text-slate-600">Event Code</span>
                  <input
                    type="text"
                    value={eventCode}
                    onChange={(e) => setEventCode(e.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-blue-700 focus:outline-none"
                  />
                </label>
                <label className="text-xs">
                  <span className="font-medium text-slate-600">Faculty Sponsor</span>
                  <input
                    type="text"
                    value={sponsor}
                    onChange={(e) => setSponsor(e.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-700 focus:outline-none"
                  />
                </label>
              </>
            )}
          </div>
        </section>

        <section className="rounded-lg border border-slate-200 bg-white p-6 lg:col-span-5">
          <h2 className="text-sm font-semibold text-slate-900">
            Polymorphic Evaluation Output
          </h2>
          {errorText ? (
            <div className="mt-4 rounded-md border border-red-200 bg-red-50 p-4">
              <div className="text-xs font-semibold text-red-900">
                Constructor Rejected Input (No Stack Trace Leaked)
              </div>
              <div className="mt-2 font-mono text-xs text-red-800">{errorText}</div>
            </div>
          ) : (
            constructed &&
            sanitizedPreview && (
              <div className="mt-4 space-y-4">
                <div className="grid grid-cols-2 gap-4 border-b border-slate-100 pb-4">
                  <div>
                    <div className="text-xs text-slate-500">Effective Credit</div>
                    <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-900">
                      {constructed.effectiveAttendanceCredit().toFixed(2)}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Effective Percent</div>
                    <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-900">
                      {constructed.effectiveAttendancePercent().toFixed(1)}%
                    </div>
                  </div>
                </div>

                <dl className="divide-y divide-slate-100 text-xs">
                  <div className="flex justify-between py-2">
                    <dt className="text-slate-500">policyCode()</dt>
                    <dd className="font-mono text-slate-900">{constructed.policyCode()}</dd>
                  </div>
                  <div className="flex justify-between py-2">
                    <dt className="text-slate-500">creditWeight()</dt>
                    <dd className="font-mono tabular-nums text-slate-900">
                      {constructed.creditWeight().toFixed(2)}x
                    </dd>
                  </div>
                  <div className="flex justify-between py-2">
                    <dt className="text-slate-500">meetsThreshold({config.minThresholdPercent}%)</dt>
                    <dd
                      className={`font-semibold ${
                        constructed.meetsThreshold(config.minThresholdPercent)
                          ? 'text-emerald-700'
                          : 'text-red-700'
                      }`}
                    >
                      {constructed.meetsThreshold(config.minThresholdPercent)
                        ? 'Eligible (true)'
                        : 'Not Eligible (false)'}
                    </dd>
                  </div>
                  <div className="flex justify-between py-2">
                    <dt className="text-slate-500">Sanitized studentId</dt>
                    <dd className="font-mono text-slate-900">{sanitizedPreview.id}</dd>
                  </div>
                  <div className="flex justify-between py-2">
                    <dt className="text-slate-500">Sanitized Name</dt>
                    <dd className="font-mono text-slate-900">{sanitizedPreview.name}</dd>
                  </div>
                  <div className="flex justify-between py-2">
                    <dt className="text-slate-500">Sanitized Course</dt>
                    <dd className="font-mono text-slate-900">{sanitizedPreview.course}</dd>
                  </div>
                </dl>

                <p className="text-xs text-slate-600">{constructed.policySummary()}</p>
              </div>
            )
          )}
        </section>
      </div>
    </div>
  );
}
