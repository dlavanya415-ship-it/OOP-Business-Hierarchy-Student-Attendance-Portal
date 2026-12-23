/**
 * TypeScript mirror of the Java 21 OOP Business Hierarchy in /java-attendance-portal.
 * Executes the exact validation, control-character stripping, polymorphic policy credit
 * rules, deterministic 45,000-record seeding, filtering, summary, and pagination clamping
 * logic directly in the browser with performance.now() timing measurements.
 */

export class AttendanceValidationException extends Error {
  public readonly errorCode: string;

  constructor(errorCode: string, safeMessage: string) {
    super(AttendanceValidationException.sanitizeMessage(safeMessage));
    this.name = 'AttendanceValidationException';
    this.errorCode = !errorCode || !errorCode.trim() ? 'VALIDATION_ERROR' : errorCode.trim();
  }

  public formatSafeError(): string {
    return `[${this.errorCode}] ${this.message}`;
  }

  private static sanitizeMessage(message: string): string {
    if (!message || !message.trim()) {
      return 'The provided input failed validation.';
    }
    let cleaned = '';
    for (let i = 0; i < message.length; i++) {
      const code = message.charCodeAt(i);
      if (code >= 0x20 && code !== 0x7f && !(code >= 0x80 && code <= 0x9f)) {
        cleaned += message[i];
      }
    }
    const trimmed = cleaned.trim();
    return trimmed.length === 0 ? 'The provided input failed validation.' : trimmed;
  }
}

const STUDENT_ID_RE = /^[A-Z0-9-]{4,24}$/;
const COURSE_CODE_RE = /^[A-Z]{2,6}-\d{3}[A-Z]?$/;
const REFERENCE_RE = /^[A-Z0-9][A-Z0-9/_-]{2,39}$/;

export const InputValidator = {
  MAX_ID_LENGTH: 24,
  MAX_NAME_LENGTH: 80,
  MAX_COURSE_LENGTH: 16,
  MAX_DEPT_LENGTH: 32,
  MAX_REF_LENGTH: 40,

  stripControlChars(raw: string): string {
    let out = '';
    for (let i = 0; i < raw.length; i++) {
      const code = raw.charCodeAt(i);
      if (code < 0x20 || code === 0x7f || (code >= 0x80 && code <= 0x9f)) {
        continue;
      }
      out += raw[i];
    }
    return out.trim();
  },

  containsControlChars(raw: string): boolean {
    for (let i = 0; i < raw.length; i++) {
      const code = raw.charCodeAt(i);
      if (code < 0x20 || code === 0x7f || (code >= 0x80 && code <= 0x9f)) {
        return true;
      }
    }
    return false;
  },

  requireCleanText(raw: string | null | undefined, fieldName: string, maxLength: number): string {
    if (raw === null || raw === undefined) {
      throw new AttendanceValidationException('NULL_FIELD', `${fieldName} must not be null.`);
    }
    const cleaned = InputValidator.stripControlChars(raw);
    if (cleaned.length === 0) {
      throw new AttendanceValidationException('BLANK_FIELD', `${fieldName} must not be blank.`);
    }
    if (cleaned.length > maxLength) {
      throw new AttendanceValidationException(
        'LENGTH_EXCEEDED',
        `${fieldName} exceeds maximum length of ${maxLength} characters.`,
      );
    }
    return cleaned;
  },

  requireStudentId(raw: string | null | undefined): string {
    const cleaned = InputValidator.requireCleanText(raw, 'studentId', InputValidator.MAX_ID_LENGTH).toUpperCase();
    if (!STUDENT_ID_RE.test(cleaned)) {
      throw new AttendanceValidationException(
        'INVALID_STUDENT_ID',
        'studentId must contain 4-24 uppercase alphanumeric characters or hyphens.',
      );
    }
    return cleaned;
  },

  requireCourseCode(raw: string | null | undefined): string {
    const cleaned = InputValidator.requireCleanText(raw, 'courseCode', InputValidator.MAX_COURSE_LENGTH).toUpperCase();
    if (!COURSE_CODE_RE.test(cleaned)) {
      throw new AttendanceValidationException(
        'INVALID_COURSE_CODE',
        'courseCode must match format DEPT-101 (e.g., CS-201).',
      );
    }
    return cleaned;
  },

  requireReferenceCode(raw: string | null | undefined, fieldName: string): string {
    const cleaned = InputValidator.requireCleanText(raw, fieldName, InputValidator.MAX_REF_LENGTH).toUpperCase();
    if (!REFERENCE_RE.test(cleaned)) {
      throw new AttendanceValidationException(
        'INVALID_REFERENCE',
        `${fieldName} must be 3-40 uppercase alphanumeric characters with '-', '_', or '/'.`,
      );
    }
    return cleaned;
  },

  validateStrictQuery(rawQuery: string | null | undefined, maxQueryLength: number): string {
    if (rawQuery === null || rawQuery === undefined) {
      throw new AttendanceValidationException('NULL_QUERY', 'Search query must not be null.');
    }
    if (InputValidator.containsControlChars(rawQuery)) {
      throw new AttendanceValidationException(
        'CONTROL_CHAR_QUERY',
        'Search query must not contain control characters.',
      );
    }
    const trimmed = rawQuery.trim();
    if (trimmed.length === 0) {
      throw new AttendanceValidationException('BLANK_QUERY', 'Search query must not be blank.');
    }
    if (trimmed.length > maxQueryLength) {
      throw new AttendanceValidationException(
        'OVERSIZED_QUERY',
        `Search query exceeds maximum allowed length of ${maxQueryLength} characters.`,
      );
    }
    return trimmed;
  },

  validateOptionalQuery(rawQuery: string | null | undefined, maxQueryLength: number): string | null {
    if (rawQuery === null || rawQuery === undefined) {
      return null;
    }
    return InputValidator.validateStrictQuery(rawQuery, maxQueryLength);
  },

  requireWeight(weight: number, fieldName: string): number {
    if (!Number.isFinite(weight) || weight <= 0.0 || weight > 1.5) {
      throw new AttendanceValidationException(
        'INVALID_WEIGHT',
        `${fieldName} must be a finite value in (0.0, 1.5].`,
      );
    }
    return weight;
  },

  requirePercentRange(value: number, fieldName: string): number {
    if (!Number.isFinite(value) || value < 0.0 || value > 100.0) {
      throw new AttendanceValidationException(
        'OUT_OF_RANGE',
        `${fieldName} must be between 0.0 and 100.0.`,
      );
    }
    return value;
  },

  requireSessionCounts(attendedSessions: number, totalSessions: number): void {
    if (!Number.isInteger(totalSessions) || totalSessions < 1 || totalSessions > 500) {
      throw new AttendanceValidationException(
        'INVALID_TOTAL_SESSIONS',
        'totalSessions must be between 1 and 500.',
      );
    }
    if (!Number.isInteger(attendedSessions) || attendedSessions < 0 || attendedSessions > totalSessions) {
      throw new AttendanceValidationException(
        'INVALID_ATTENDED_SESSIONS',
        `attendedSessions must be between 0 and totalSessions (${totalSessions}).`,
      );
    }
  },

  clampPage(requestedPage: number): number {
    return Math.max(1, Math.trunc(Number.isFinite(requestedPage) ? requestedPage : 1));
  },

  clampPageSize(requestedPageSize: number, defaultPageSize: number, maxPageSize: number): number {
    const intVal = Math.trunc(Number.isFinite(requestedPageSize) ? requestedPageSize : 0);
    if (intVal <= 0) {
      return defaultPageSize;
    }
    return Math.min(intVal, maxPageSize);
  },
};

export interface AttendanceConfig {
  datasetSize: number;
  randomSeed: number;
  minThresholdPercent: number;
  regularWeight: number;
  medicalWeight: number;
  onDutyWeight: number;
  defaultPageSize: number;
  maxPageSize: number;
  maxQueryLength: number;
  seedBudgetMs: number;
  evaluateBudgetMs: number;
  filterBudgetMs: number;
}

export const DEFAULT_CONFIG: AttendanceConfig = {
  datasetSize: 45_000,
  randomSeed: 20260417,
  minThresholdPercent: 75.0,
  regularWeight: 1.0,
  medicalWeight: 0.8,
  onDutyWeight: 1.0,
  defaultPageSize: 25,
  maxPageSize: 200,
  maxQueryLength: 80,
  seedBudgetMs: 500,
  evaluateBudgetMs: 250,
  filterBudgetMs: 250,
};

export function validateConfig(cfg: AttendanceConfig): AttendanceConfig {
  const check = (val: number, min: number, max: number, key: string) => {
    if (!Number.isFinite(val) || val < min || val > max) {
      throw new AttendanceValidationException('CONFIG_OUT_OF_RANGE', `${key} must be between ${min} and ${max}.`);
    }
  };
  check(cfg.datasetSize, 0, 500_000, 'attendance.dataset.size');
  check(cfg.minThresholdPercent, 0, 100, 'attendance.min.threshold.percent');
  check(cfg.regularWeight, 0.1, 1.5, 'attendance.weight.regular');
  check(cfg.medicalWeight, 0.05, 1.5, 'attendance.weight.medical');
  check(cfg.onDutyWeight, 0.05, 1.5, 'attendance.weight.on_duty');
  check(cfg.maxPageSize, 1, 1000, 'attendance.pagination.max_page_size');
  check(cfg.defaultPageSize, 1, cfg.maxPageSize, 'attendance.pagination.default_page_size');
  check(cfg.maxQueryLength, 4, 256, 'attendance.validation.max_query_length');
  check(cfg.seedBudgetMs, 1, 60_000, 'attendance.budget.seed_ms');
  check(cfg.evaluateBudgetMs, 1, 60_000, 'attendance.budget.evaluate_ms');
  check(cfg.filterBudgetMs, 1, 60_000, 'attendance.budget.filter_ms');
  return { ...cfg };
}

export interface AttendancePolicy {
  policyCode(): string;
  creditWeight(): number;
  effectiveAttendanceCredit(): number;
  effectiveAttendancePercent(): number;
  countsTowardCompliance(): boolean;
  policySummary(): string;
  meetsThreshold(minThresholdPercent: number): boolean;
}

export type RecordCategory = 'Regular' | 'Medical Leave' | 'On Duty';

export abstract class AttendanceRecord implements AttendancePolicy {
  public readonly studentId: string;
  public readonly studentName: string;
  public readonly department: string;
  public readonly courseCode: string;
  public readonly recordedDate: string;
  public readonly attendedSessions: number;
  public readonly totalSessions: number;

  protected constructor(
    studentId: string,
    studentName: string,
    department: string,
    courseCode: string,
    recordedDate: string,
    attendedSessions: number,
    totalSessions: number,
  ) {
    this.studentId = InputValidator.requireStudentId(studentId);
    this.studentName = InputValidator.requireCleanText(studentName, 'studentName', InputValidator.MAX_NAME_LENGTH);
    this.department = InputValidator.requireCleanText(department, 'department', InputValidator.MAX_DEPT_LENGTH);
    this.courseCode = InputValidator.requireCourseCode(courseCode);
    if (!recordedDate || !recordedDate.trim()) {
      throw new AttendanceValidationException('NULL_DATE', 'recordedDate must not be null.');
    }
    InputValidator.requireSessionCounts(attendedSessions, totalSessions);
    this.recordedDate = InputValidator.stripControlChars(recordedDate);
    this.attendedSessions = attendedSessions;
    this.totalSessions = totalSessions;
  }

  public rawAttendancePercent(): number {
    return (this.attendedSessions * 100.0) / this.totalSessions;
  }

  public abstract recordType(): RecordCategory;
  public abstract justificationNote(): string;
  public abstract policyCode(): string;
  public abstract creditWeight(): number;
  public abstract policySummary(): string;

  public effectiveAttendanceCredit(): number {
    const rawWeighted = this.attendedSessions * this.creditWeight();
    return Math.min(this.totalSessions, Math.max(0.0, rawWeighted));
  }

  public effectiveAttendancePercent(): number {
    return (this.effectiveAttendanceCredit() * 100.0) / this.totalSessions;
  }

  public countsTowardCompliance(): boolean {
    return true;
  }

  public meetsThreshold(minThresholdPercent: number): boolean {
    return this.countsTowardCompliance() && this.effectiveAttendancePercent() >= minThresholdPercent;
  }

  public matchesQuery(lowerQuery: string): boolean {
    return (
      this.studentId.toLowerCase().includes(lowerQuery) ||
      this.studentName.toLowerCase().includes(lowerQuery) ||
      this.department.toLowerCase().includes(lowerQuery) ||
      this.courseCode.toLowerCase().includes(lowerQuery) ||
      this.recordType().toLowerCase().includes(lowerQuery) ||
      this.policyCode().toLowerCase().includes(lowerQuery)
    );
  }
}

export class RegularAttendanceRecord extends AttendanceRecord {
  public readonly weight: number;
  public readonly sessionMode: string;

  constructor(
    studentId: string,
    studentName: string,
    department: string,
    courseCode: string,
    recordedDate: string,
    attendedSessions: number,
    totalSessions: number,
    weight: number,
    sessionMode: string,
  ) {
    super(studentId, studentName, department, courseCode, recordedDate, attendedSessions, totalSessions);
    this.weight = InputValidator.requireWeight(weight, 'regularWeight');
    this.sessionMode = InputValidator.requireCleanText(sessionMode, 'sessionMode', InputValidator.MAX_DEPT_LENGTH);
  }

  public policyCode(): string {
    return 'POL-REG';
  }

  public recordType(): RecordCategory {
    return 'Regular';
  }

  public creditWeight(): number {
    return this.weight;
  }

  public justificationNote(): string {
    return `Standard ${this.sessionMode} attendance`;
  }

  public policySummary(): string {
    return `Standard session credited at ${this.weight.toFixed(2)}x weight (${this.sessionMode}).`;
  }
}

export class MedicalLeaveRecord extends AttendanceRecord {
  public readonly medicalWeight: number;
  public readonly certificateRef: string;
  public readonly verifiedByClinic: boolean;

  constructor(
    studentId: string,
    studentName: string,
    department: string,
    courseCode: string,
    recordedDate: string,
    attendedSessions: number,
    totalSessions: number,
    medicalWeight: number,
    certificateRef: string,
    verifiedByClinic: boolean,
  ) {
    super(studentId, studentName, department, courseCode, recordedDate, attendedSessions, totalSessions);
    this.medicalWeight = InputValidator.requireWeight(medicalWeight, 'medicalWeight');
    this.certificateRef = InputValidator.requireReferenceCode(certificateRef, 'certificateRef');
    this.verifiedByClinic = verifiedByClinic;
  }

  public policyCode(): string {
    return this.verifiedByClinic ? 'POL-MED' : 'POL-MED-PEND';
  }

  public recordType(): RecordCategory {
    return 'Medical Leave';
  }

  public creditWeight(): number {
    return this.verifiedByClinic ? this.medicalWeight : 0.0;
  }

  public override countsTowardCompliance(): boolean {
    return this.verifiedByClinic;
  }

  public justificationNote(): string {
    return `Medical ref ${this.certificateRef}${this.verifiedByClinic ? ' (clinic verified)' : ' (pending verification)'}`;
  }

  public policySummary(): string {
    if (!this.verifiedByClinic) {
      return 'Pending clinic verification; 0.00x credit applied until approved.';
    }
    return `Clinic-verified medical leave credited at ${this.medicalWeight.toFixed(2)}x weight (${this.certificateRef}).`;
  }
}

export class OnDutyAttendanceRecord extends AttendanceRecord {
  public readonly onDutyWeight: number;
  public readonly eventCode: string;
  public readonly facultySponsor: string;

  constructor(
    studentId: string,
    studentName: string,
    department: string,
    courseCode: string,
    recordedDate: string,
    attendedSessions: number,
    totalSessions: number,
    onDutyWeight: number,
    eventCode: string,
    facultySponsor: string,
  ) {
    super(studentId, studentName, department, courseCode, recordedDate, attendedSessions, totalSessions);
    this.onDutyWeight = InputValidator.requireWeight(onDutyWeight, 'onDutyWeight');
    this.eventCode = InputValidator.requireReferenceCode(eventCode, 'eventCode');
    this.facultySponsor = InputValidator.requireCleanText(facultySponsor, 'facultySponsor', InputValidator.MAX_NAME_LENGTH);
  }

  public policyCode(): string {
    return 'POL-OD';
  }

  public recordType(): RecordCategory {
    return 'On Duty';
  }

  public creditWeight(): number {
    return this.onDutyWeight;
  }

  public justificationNote(): string {
    return `Event ${this.eventCode} · Sponsor: ${this.facultySponsor}`;
  }

  public policySummary(): string {
    return `Official on-duty credit at ${this.onDutyWeight.toFixed(2)}x weight (event ${this.eventCode}).`;
  }
}

const FIRST_NAMES = [
  'Aarav', 'Elena', 'Marcus', 'Priya', 'Daniel', 'Sofia', 'Liam', 'Nadia',
  'Rohan', 'Hannah', 'Julian', 'Mei', 'Kiran', 'Claire', 'Devon', 'Talia',
  'Noah', 'Ananya', 'Lucas', 'Farah', 'Owen', 'Keiko', 'Mateo', 'Zara',
];

const LAST_NAMES = [
  'Sharma', 'Kowalski', 'Okafor', 'Patel', 'Rivera', 'Bennett', 'Nguyen', 'Haddad',
  'Iyer', 'Fischer', 'Moreau', 'Tanaka', 'Nair', 'Brooks', 'Mensah', 'Costa',
  'Lindqvist', 'Verma', 'Alvarez', 'Rahman', 'Carter', 'Sato', 'Reyes', 'Malik',
];

export const DEPARTMENTS = [
  'Computer Science',
  'Electrical Engineering',
  'Mechanical Engineering',
  'Applied Mathematics',
  'Biomedical Systems',
  'Civil Infrastructure',
];

const COURSE_CODES = [
  ['CS-201', 'CS-304', 'CS-312', 'CS-401'],
  ['EE-210', 'EE-305', 'EE-322', 'EE-415'],
  ['ME-202', 'ME-310', 'ME-340', 'ME-408'],
  ['AM-204', 'AM-301', 'AM-318', 'AM-402'],
  ['BM-215', 'BM-309', 'BM-325', 'BM-410'],
  ['CE-208', 'CE-314', 'CE-330', 'CE-412'],
];

const SESSION_MODES = ['Lecture', 'Laboratory', 'Seminar', 'Workshop'];
const SPONSORS = [
  'Dr. R. Subramanian', 'Prof. E. Halvorsen', 'Dr. M. Al-Mansoor',
  'Prof. K. Takahashi', 'Dr. L. Fernandez', 'Prof. S. Bhattacharya',
];

/** Fast deterministic PRNG (Mulberry32) for reproducible 45,000-record seeding. */
function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function formatOffsetDate(days: number): string {
  const base = Date.UTC(2026, 0, 12);
  const dt = new Date(base + days * 86_400_000);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export interface FilterCriteria {
  query: string | null;
  recordType: RecordCategory | null;
  compliantOnly: boolean | null;
  minPercent: number;
  maxPercent: number;
}

export interface PageResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  pageClamped: boolean;
  pageSizeClamped: boolean;
}

export interface TimingReport {
  seedMs: number;
  evaluateMs: number;
  filterMs: number;
  seedBudgetMs: number;
  evaluateBudgetMs: number;
  filterBudgetMs: number;
}

export interface DepartmentStat {
  department: string;
  total: number;
  eligible: number;
  rate: number;
}

export interface AttendanceSummary {
  totalRecords: number;
  eligibleCount: number;
  belowThresholdCount: number;
  regularCount: number;
  medicalCount: number;
  medicalPendingCount: number;
  onDutyCount: number;
  averageEffectivePercent: number;
  minEffectivePercent: number;
  maxEffectivePercent: number;
  thresholdPercent: number;
  eligibilityRatePercent: number;
  departments: DepartmentStat[];
}

export class AttendanceEngine {
  public readonly config: AttendanceConfig;

  constructor(config: AttendanceConfig) {
    this.config = validateConfig(config);
  }

  public seedRecords(count = this.config.datasetSize): AttendanceRecord[] {
    if (!Number.isInteger(count) || count < 0 || count > 500_000) {
      throw new AttendanceValidationException(
        'INVALID_DATASET_SIZE',
        'Requested dataset size must be between 0 and 500000.',
      );
    }
    const records: AttendanceRecord[] = new Array(count);
    const next = createRng(this.config.randomSeed);

    for (let i = 0; i < count; i++) {
      const deptIdx = Math.floor(next() * DEPARTMENTS.length);
      const dept = DEPARTMENTS[deptIdx];
      const courses = COURSE_CODES[deptIdx];
      const course = courses[Math.floor(next() * courses.length)];
      const studentId = `STU-${String(100_000 + i).padStart(6, '0')}`;
      const studentName = `${FIRST_NAMES[Math.floor(next() * FIRST_NAMES.length)]} ${LAST_NAMES[Math.floor(next() * LAST_NAMES.length)]}`;
      const date = formatOffsetDate(Math.floor(next() * 120));
      const totalSessions = 30 + Math.floor(next() * 31);
      const attended = Math.min(totalSessions, Math.round(totalSessions * (0.58 + next() * 0.42)));
      const bucket = Math.floor(next() * 100);

      if (bucket < 72) {
        records[i] = new RegularAttendanceRecord(
          studentId,
          studentName,
          dept,
          course,
          date,
          attended,
          totalSessions,
          this.config.regularWeight,
          SESSION_MODES[Math.floor(next() * SESSION_MODES.length)],
        );
      } else if (bucket < 88) {
        const verified = Math.floor(next() * 100) < 86;
        const certRef = `MED-${String(10_000 + (i % 89_999)).padStart(5, '0')}`;
        records[i] = new MedicalLeaveRecord(
          studentId,
          studentName,
          dept,
          course,
          date,
          attended,
          totalSessions,
          this.config.medicalWeight,
          certRef,
          verified,
        );
      } else {
        const eventCode = `OD-2026-${String(1 + (i % 9999)).padStart(4, '0')}`;
        const sponsor = SPONSORS[Math.floor(next() * SPONSORS.length)];
        records[i] = new OnDutyAttendanceRecord(
          studentId,
          studentName,
          dept,
          course,
          date,
          attended,
          totalSessions,
          this.config.onDutyWeight,
          eventCode,
          sponsor,
        );
      }
    }
    return records;
  }

  public evaluate(records: AttendanceRecord[]): AttendanceSummary {
    const threshold = this.config.minThresholdPercent;
    if (records.length === 0) {
      return {
        totalRecords: 0,
        eligibleCount: 0,
        belowThresholdCount: 0,
        regularCount: 0,
        medicalCount: 0,
        medicalPendingCount: 0,
        onDutyCount: 0,
        averageEffectivePercent: 0,
        minEffectivePercent: 0,
        maxEffectivePercent: 0,
        thresholdPercent: threshold,
        eligibilityRatePercent: 0,
        departments: [],
      };
    }

    let eligible = 0;
    let belowThreshold = 0;
    let regularCount = 0;
    let medicalCount = 0;
    let medicalPendingCount = 0;
    let onDutyCount = 0;
    let sumPercent = 0;
    let minPercent = Number.POSITIVE_INFINITY;
    let maxPercent = Number.NEGATIVE_INFINITY;

    const deptTotals = new Map<string, number>();
    const deptEligible = new Map<string, number>();

    for (let i = 0; i < records.length; i++) {
      const record = records[i];
      const policy: AttendancePolicy = record;
      const pct = policy.effectiveAttendancePercent();
      const meets = policy.meetsThreshold(threshold);

      sumPercent += pct;
      if (pct < minPercent) minPercent = pct;
      if (pct > maxPercent) maxPercent = pct;
      if (meets) eligible++;
      else belowThreshold++;

      if (record instanceof RegularAttendanceRecord) {
        regularCount++;
      } else if (record instanceof MedicalLeaveRecord) {
        medicalCount++;
        if (!record.verifiedByClinic) medicalPendingCount++;
      } else if (record instanceof OnDutyAttendanceRecord) {
        onDutyCount++;
      }

      deptTotals.set(record.department, (deptTotals.get(record.department) ?? 0) + 1);
      if (meets) {
        deptEligible.set(record.department, (deptEligible.get(record.department) ?? 0) + 1);
      }
    }

    const departments: DepartmentStat[] = Array.from(deptTotals.entries())
      .map(([department, total]) => {
        const deptOk = deptEligible.get(department) ?? 0;
        return {
          department,
          total,
          eligible: deptOk,
          rate: total === 0 ? 0 : (deptOk * 100) / total,
        };
      })
      .sort((a, b) => b.rate - a.rate);

    return {
      totalRecords: records.length,
      eligibleCount: eligible,
      belowThresholdCount: belowThreshold,
      regularCount,
      medicalCount,
      medicalPendingCount,
      onDutyCount,
      averageEffectivePercent: sumPercent / records.length,
      minEffectivePercent: minPercent,
      maxEffectivePercent: maxPercent,
      thresholdPercent: threshold,
      eligibilityRatePercent: (eligible * 100) / records.length,
      departments,
    };
  }

  public filter(records: AttendanceRecord[], criteria: FilterCriteria): AttendanceRecord[] {
    InputValidator.requirePercentRange(criteria.minPercent, 'minPercent');
    InputValidator.requirePercentRange(criteria.maxPercent, 'maxPercent');
    if (criteria.minPercent > criteria.maxPercent) {
      throw new AttendanceValidationException(
        'INVALID_PERCENT_RANGE',
        'minPercent must be less than or equal to maxPercent.',
      );
    }

    const validatedQuery = InputValidator.validateOptionalQuery(criteria.query, this.config.maxQueryLength);
    const lowerQuery = validatedQuery ? validatedQuery.toLowerCase() : null;
    const threshold = this.config.minThresholdPercent;

    if (records.length === 0) return [];

    const out: AttendanceRecord[] = [];
    for (let i = 0; i < records.length; i++) {
      const record = records[i];
      if (criteria.recordType && record.recordType() !== criteria.recordType) {
        continue;
      }
      const pct = record.effectiveAttendancePercent();
      if (pct < criteria.minPercent || pct > criteria.maxPercent) {
        continue;
      }
      if (criteria.compliantOnly !== null && record.meetsThreshold(threshold) !== criteria.compliantOnly) {
        continue;
      }
      if (lowerQuery && !record.matchesQuery(lowerQuery)) {
        continue;
      }
      out.push(record);
    }
    return out;
  }

  public paginate<T>(items: T[], requestedPage: number, requestedPageSize: number): PageResult<T> {
    const clampedSize = InputValidator.clampPageSize(
      requestedPageSize,
      this.config.defaultPageSize,
      this.config.maxPageSize,
    );
    const sizeClamped = clampedSize !== requestedPageSize;

    const totalItems = items.length;
    if (totalItems === 0) {
      const clampedPage = InputValidator.clampPage(requestedPage);
      return {
        items: [],
        page: clampedPage,
        pageSize: clampedSize,
        totalItems: 0,
        totalPages: 0,
        pageClamped: clampedPage !== requestedPage,
        pageSizeClamped: sizeClamped,
      };
    }

    const totalPages = Math.ceil(totalItems / clampedSize);
    const clampedPage = Math.min(InputValidator.clampPage(requestedPage), totalPages);
    const pageClamped = clampedPage !== requestedPage;
    const from = (clampedPage - 1) * clampedSize;
    return {
      items: items.slice(from, Math.min(from + clampedSize, totalItems)),
      page: clampedPage,
      pageSize: clampedSize,
      totalItems,
      totalPages,
      pageClamped,
      pageSizeClamped: sizeClamped,
    };
  }
}

export interface TestCaseResult {
  id: string;
  name: string;
  category: string;
  passed: boolean;
  durationMs: number;
  detail: string;
}

export function runEdgeCaseTests(config: AttendanceConfig, records: AttendanceRecord[]): TestCaseResult[] {
  const results: TestCaseResult[] = [];
  const run = (id: string, name: string, category: string, fn: () => string) => {
    const start = performance.now();
    try {
      const detail = fn();
      results.push({ id, name, category, passed: true, durationMs: performance.now() - start, detail });
    } catch (err) {
      results.push({
        id,
        name,
        category,
        passed: false,
        durationMs: performance.now() - start,
        detail: err instanceof Error ? err.message : String(err),
      });
    }
  };

  const assert = (cond: boolean, msg: string) => {
    if (!cond) throw new Error(msg);
  };

  const expectError = (expectedCode: string, fn: () => unknown) => {
    try {
      fn();
    } catch (e) {
      if (e instanceof AttendanceValidationException && e.errorCode === expectedCode) {
        return;
      }
      throw new Error(`Expected ${expectedCode} but received ${e instanceof AttendanceValidationException ? e.errorCode : String(e)}`);
    }
    throw new Error(`Expected ${expectedCode} to be thrown`);
  };

  run('polymorphic-credits', 'Polymorphic credit calculations across subclasses', 'Polymorphism', () => {
    const reg: AttendancePolicy = new RegularAttendanceRecord('STU-100001', 'Aarav Sharma', 'Computer Science', 'CS-201', '2026-03-18', 36, 40, 1.0, 'Lecture');
    const med: AttendancePolicy = new MedicalLeaveRecord('STU-100002', 'Elena Kowalski', 'Computer Science', 'CS-201', '2026-03-18', 40, 40, 0.8, 'MED-10421', true);
    const medPend: AttendancePolicy = new MedicalLeaveRecord('STU-100003', 'Marcus Okafor', 'Applied Mathematics', 'AM-204', '2026-03-18', 40, 40, 0.8, 'MED-10422', false);
    const od: AttendancePolicy = new OnDutyAttendanceRecord('STU-100004', 'Priya Patel', 'Electrical Engineering', 'EE-305', '2026-03-18', 32, 40, 1.0, 'OD-2026-0042', 'Dr. R. Subramanian');

    assert(Math.abs(reg.effectiveAttendancePercent() - 90.0) < 1e-6, 'Regular pct mismatch');
    assert(Math.abs(med.effectiveAttendancePercent() - 80.0) < 1e-6, 'Medical pct mismatch');
    assert(med.meetsThreshold(75.0) && !med.meetsThreshold(85.0), 'Medical threshold logic failed');
    assert(medPend.effectiveAttendanceCredit() === 0 && !medPend.countsTowardCompliance(), 'Pending medical should have 0 credit');
    assert(od.policyCode() === 'POL-OD' && Math.abs(od.effectiveAttendanceCredit() - 32.0) < 1e-6, 'On-duty credit mismatch');
    return 'Regular 90.0%, Medical (verified) 80.0%, Medical (pending) 0.0%, On-Duty 80.0%';
  });

  run('control-char-stripping', 'Constructor strips C0, DEL, and C1 control characters', 'Encapsulation', () => {
    const rec = new RegularAttendanceRecord(
      'stu-100009\u0007\n',
      'Sofia\u0000 Bennett\u001b\u007f\u0085',
      'Applied\t Mathematics\r',
      'am-204\u000b',
      '2026-03-18',
      30,
      40,
      1.0,
      'Lab\u0008oratory',
    );
    assert(rec.studentId === 'STU-100009', 'studentId not cleaned');
    assert(rec.studentName === 'Sofia Bennett', 'studentName not cleaned');
    assert(rec.department === 'Applied Mathematics', 'department not cleaned');
    assert(rec.courseCode === 'AM-204', 'courseCode not cleaned');
    assert(rec.sessionMode === 'Laboratory', 'sessionMode not cleaned');
    return 'All 5 fields normalized with zero control characters retained';
  });

  run('invalid-constructors', 'Invalid constructor inputs fail with typed error codes', 'Validation', () => {
    expectError('INVALID_STUDENT_ID', () => new RegularAttendanceRecord('X', 'Elena', 'CS', 'CS-201', '2026-03-18', 10, 20, 1.0, 'Lecture'));
    expectError('INVALID_ATTENDED_SESSIONS', () => new RegularAttendanceRecord('STU-100010', 'Elena', 'CS', 'CS-201', '2026-03-18', 25, 20, 1.0, 'Lecture'));
    expectError('INVALID_WEIGHT', () => new MedicalLeaveRecord('STU-100011', 'Elena', 'CS', 'CS-201', '2026-03-18', 15, 20, -0.5, 'MED-1001', true));
    expectError('BLANK_FIELD', () => new OnDutyAttendanceRecord('STU-100012', 'Elena', 'CS', 'CS-201', '2026-03-18', 15, 20, 1.0, '   ', 'Dr. A'));
    expectError('NULL_DATE', () => new RegularAttendanceRecord('STU-100013', 'Elena', 'CS', 'CS-201', '', 15, 20, 1.0, 'Lecture'));
    return 'Rejected bad ID, session overflow, negative weight, blank event code, and empty date';
  });

  run('empty-dataset', 'Empty dataset evaluates, filters, and paginates safely', 'Edge Cases', () => {
    const engine = new AttendanceEngine(config);
    const summary = engine.evaluate([]);
    assert(summary.totalRecords === 0 && summary.averageEffectivePercent === 0, 'Empty summary invalid');
    const filtered = engine.filter([], { query: null, recordType: null, compliantOnly: null, minPercent: 0, maxPercent: 100 });
    assert(filtered.length === 0, 'Empty filter invalid');
    const page = engine.paginate([], 0, 5000);
    assert(page.items.length === 0 && page.page === 1 && page.pageSize === config.maxPageSize && page.pageClamped && page.pageSizeClamped, 'Empty pagination clamping invalid');
    return `Safe zero summary, clamped page=1 and pageSize=${config.maxPageSize}`;
  });

  run('query-hygiene', 'Rejects null, blank, control-char, and oversized queries', 'Security', () => {
    expectError('NULL_QUERY', () => InputValidator.validateStrictQuery(null, config.maxQueryLength));
    expectError('BLANK_QUERY', () => InputValidator.validateStrictQuery('    ', config.maxQueryLength));
    expectError('CONTROL_CHAR_QUERY', () => InputValidator.validateStrictQuery('CS-201\u0007', config.maxQueryLength));
    expectError('OVERSIZED_QUERY', () => InputValidator.validateStrictQuery('A'.repeat(config.maxQueryLength + 1), config.maxQueryLength));
    const engine = new AttendanceEngine(config);
    expectError('INVALID_PERCENT_RANGE', () => engine.filter([], { query: null, recordType: null, compliantOnly: null, minPercent: 90, maxPercent: 50 }));
    return `Enforced maxQueryLength=${config.maxQueryLength} and minPercent <= maxPercent`;
  });

  run('pagination-clamping', 'Clamps negative, zero, and out-of-bounds pagination', 'Edge Cases', () => {
    const engine = new AttendanceEngine(config);
    const sample = engine.seedRecords(55);
    const neg = engine.paginate(sample, -4, 0);
    assert(neg.page === 1 && neg.pageSize === config.defaultPageSize && neg.pageClamped && neg.pageSizeClamped, 'Negative clamp failed');
    const over = engine.paginate(sample, 999, 2000);
    assert(over.page === 1 && over.pageSize === config.maxPageSize && over.items.length === 55, 'Overflow clamp failed');
    return `(-4, 0) → (1, ${config.defaultPageSize}); (999, 2000) → (1, ${config.maxPageSize})`;
  });

  run('config-validation', 'Rejects out-of-range config parameters safely', 'Security', () => {
    expectError('CONFIG_OUT_OF_RANGE', () => validateConfig({ ...config, datasetSize: 9_999_999 }));
    expectError('CONFIG_OUT_OF_RANGE', () => validateConfig({ ...config, defaultPageSize: config.maxPageSize + 50 }));
    expectError('CONFIG_OUT_OF_RANGE', () => validateConfig({ ...config, minThresholdPercent: 120 }));
    return 'Blocked oversized dataset, defaultPageSize > maxPageSize, and threshold > 100%';
  });

  run('exception-safety', 'Formatted exception strips control chars and omits stack traces', 'Security', () => {
    const ex = new AttendanceValidationException('TEST_ERR', 'Unsafe\nmessage\u0007here');
    assert(ex.formatSafeError() === '[TEST_ERR] Unsafemessagehere', 'Safe format mismatch');
    assert(!InputValidator.containsControlChars(ex.message), 'Control char leaked');
    return `Formatted output: "${ex.formatSafeError()}"`;
  });

  run('timing-budgets', '45,000-record evaluate & filter meet configured timing budgets', 'Performance', () => {
    const engine = new AttendanceEngine(config);
    const t0 = performance.now();
    const summary = engine.evaluate(records);
    const evalMs = performance.now() - t0;

    const t1 = performance.now();
    const matches = engine.filter(records, {
      query: 'Computer Science',
      recordType: null,
      compliantOnly: null,
      minPercent: 0,
      maxPercent: 100,
    });
    const filterMs = performance.now() - t1;

    assert(summary.totalRecords === records.length, 'Summary count mismatch');
    assert(summary.regularCount + summary.medicalCount + summary.onDutyCount === records.length, 'Type sum mismatch');
    assert(evalMs <= config.evaluateBudgetMs, `Evaluate took ${evalMs.toFixed(1)}ms > ${config.evaluateBudgetMs}ms`);
    assert(filterMs <= config.filterBudgetMs, `Filter took ${filterMs.toFixed(1)}ms > ${config.filterBudgetMs}ms`);
    return `n=${records.length.toLocaleString()}, matches=${matches.length.toLocaleString()}, eval=${evalMs.toFixed(1)}ms (≤${config.evaluateBudgetMs}ms), filter=${filterMs.toFixed(1)}ms (≤${config.filterBudgetMs}ms)`;
  });

  return results;
}
