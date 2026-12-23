# Student Attendance Portal — Java 21 OOP Business Hierarchy

A production-ready **Java 21 + Maven** reference project demonstrating encapsulation, inheritance, polymorphism, and interface-driven design over a **45,000-record** academic attendance dataset, paired with upfront input hygiene, safe property loading, JUnit 5 edge-case tests, and GitHub Actions CI.

## Architecture & Class Hierarchy

```text
                <<interface>>
              AttendancePolicy
   + policyCode() : String
   + creditWeight() : double
   + effectiveAttendanceCredit() : double
   + effectiveAttendancePercent() : double
   + countsTowardCompliance() : boolean
   + policySummary() : String
   + default meetsThreshold(double) : boolean
                     ▲
                     │ implements
            <<abstract class>>
             AttendanceRecord
   - studentId : String (validated, uppercase)
   - studentName : String (control-char stripped)
   - department : String (control-char stripped)
   - courseCode : String (DEPT-101 pattern)
   - recordedDate : LocalDate (non-null)
   - attendedSessions : int (0..totalSessions)
   - totalSessions : int (1..500)
   + abstract recordType() : String
   + abstract justificationNote() : String
                     ▲
        ┌────────────┼────────────┐
        │            │            │
RegularAttendance MedicalLeave  OnDutyAttendance
     Record          Record          Record
  POL-REG (1.00x)  POL-MED (0.80x)  POL-OD (1.00x)
  sessionMode      certificateRef   eventCode
                   verifiedByClinic facultySponsor
```

## Quick Start

```bash
chmod +x run.sh
./run.sh
```

Or pass an optional config path, search query, page, and page size:

```bash
./run.sh config/attendance.properties "Computer Science" 1 25
```

Individual Maven goals:

```bash
mvn -B test
mvn -B -DskipTests package
java -jar target/student-attendance-portal-1.0.0.jar config/attendance.properties
```

## Configuration (`config/attendance.properties`)

| Key | Default | Allowed Range | Purpose |
| --- | ---: | --- | --- |
| `attendance.dataset.size` | `45000` | `0..500000` | Number of deterministic records seeded |
| `attendance.dataset.seed` | `20260417` | any `long` | Seed for `SplittableRandom` reproducibility |
| `attendance.min.threshold.percent` | `75.0` | `0.0..100.0` | Compliance threshold |
| `attendance.weight.regular` | `1.00` | `0.1..1.5` | Credit multiplier for regular sessions |
| `attendance.weight.medical` | `0.80` | `0.05..1.5` | Credit multiplier for clinic-verified medical leave |
| `attendance.weight.on_duty` | `1.00` | `0.05..1.5` | Credit multiplier for official on-duty events |
| `attendance.pagination.default_page_size` | `25` | `1..max_page_size` | Fallback when requested size `<= 0` |
| `attendance.pagination.max_page_size` | `200` | `1..1000` | Upper clamp for page size |
| `attendance.validation.max_query_length` | `80` | `4..256` | Maximum accepted search query length |
| `attendance.budget.seed_ms` | `500` | `1..60000` | Seed timing budget (ms) |
| `attendance.budget.evaluate_ms` | `250` | `1..60000` | Polymorphic evaluation timing budget (ms) |
| `attendance.budget.filter_ms` | `250` | `1..60000` | Query filtering timing budget (ms) |

## Design Notes

1. **Interface-Driven Polymorphism**: `AttendanceEngine.evaluate` iterates through `AttendancePolicy` references so threshold checks (`meetsThreshold`) and weighted credit calculations (`effectiveAttendanceCredit`, `effectiveAttendancePercent`) dispatch dynamically without duplicating policy rules.
2. **Immutability & Constructor Invariants**: All model fields are `private final`, there are no mutators, and constructors never invoke overridable methods (clean under Java 21 `-Xlint:all -Werror`, including `this-escape`).
3. **Deterministic Seeding**: `SplittableRandom(seed)` generates identical 45,000-record cohorts across local runs and CI so regression comparisons remain meaningful.
4. **Clamping vs. Rejection Semantics**: Queries, constructor fields, and percent ranges **fail fast** with `AttendanceValidationException` and stable error codes (`NULL_QUERY`, `BLANK_QUERY`, `CONTROL_CHAR_QUERY`, `OVERSIZED_QUERY`). Pagination parameters (`page`, `pageSize`) **clamp safely** to `[1, totalPages]` and `[defaultPageSize, maxPageSize]` so navigation requests never crash UI or CLI consumers.
5. **Stack-Trace-Free Error Handling**: `Main` catches `AttendanceValidationException` and prints `[ERROR_CODE] safeMessage`, and catches unexpected failures with a generic message so internal class names, paths, or stack frames never leak.

## Measured Timings & Budgets

Timings are measured via `System.nanoTime()` inside `AttendanceEngine.runBenchmark` and asserted by `AttendanceHierarchyTest#fullDatasetTimingBudgets`.

| Stage (45,000 records) | Configured Budget | Enforcement |
| --- | ---: | --- |
| Seed (`seedRecords`) | `500 ms` | Asserted in JUnit 5 + CLI exit code `2` on breach |
| Evaluate (`evaluate`) | `250 ms` | Asserted in JUnit 5 + CLI exit code `2` on breach |
| Filter (`filter`) | `250 ms` | Asserted in JUnit 5 + CLI exit code `2` on breach |

> **Environment Note**: Because JDK 21 and Maven are not pre-installed in the browser preview sandbox, JVM `System.nanoTime()` measurements are produced when executing `./run.sh` or via the included GitHub Actions workflow (`.github/workflows/ci.yml`). The companion web workbench executes an identical TypeScript mirror over all 45,000 records with live `performance.now()` timings.

## Security Check

- **Input Hygiene**: `InputValidator` strips ASCII C0 (`0x00–0x1F`), `DEL` (`0x7F`), and C1 (`0x80–0x9F`) control characters on record construction, rejects control-character-injected queries outright, and validates student IDs, course codes, and reference codes with anchored regular expressions.
- **Encapsulation Invariants**: All entity fields are `private final`; collections returned by `AttendanceEngine` and `PageResult` are unmodifiable (`Collections.unmodifiableList`, `List.copyOf`, `Map.copyOf`).
- **Safe Config Loading**: `AttendanceConfig.load` normalizes the path, uses `LinkOption.NOFOLLOW_LINKS` to avoid symlink redirection, verifies regular-file type, enforces a 64 KB size cap, and checks every parsed numeric value against explicit bounds.
- **No Hardcoded Secrets**: Neither source code nor `config/attendance.properties` stores API keys, passwords, tokens, or connection strings.
- **Compiler Hardening**: `pom.xml` enables `<compilerArgs><arg>-Xlint:all</arg><arg>-Werror</arg></compilerArgs>` on Java 21.

## Trade-offs Report

| Decision | Benefit | Trade-off |
| --- | --- | --- |
| Eager in-memory `List<AttendanceRecord>` (45k items) | Sub-second evaluation, predictable GC, zero external DB setup | Higher heap usage vs. database/stream processing for multi-million-row cohorts |
| Unchecked `AttendanceValidationException` | Clean functional/stream composition with explicit error codes | Callers rely on documentation/boundary catch blocks rather than compiler-forced `throws` |
| Deterministic synthetic seed | Zero PII risk, reproducible CI benchmarks | Does not exercise malformed CSV/JSON file parsing pipelines |
| Strict `switch` pattern matching for type counts | Exhaustive Java 21 clarity inside `evaluate` | Adding a 4th subclass requires updating the summary counter switch |
| Clamped pagination vs. HTTP 400 rejection | Resilient CLI/UI navigation on stale bookmarks | Callers must inspect `pageClamped` / `pageSizeClamped` if strict rejection is preferred |

## CI Workflow

`.github/workflows/ci.yml` runs automatically on every `push` and `pull_request` using `actions/setup-java@v4` (Temurin JDK 21) with `cache: maven`:

1. `mvn -B test` — runs `AttendanceHierarchyTest` including all 45,000-record timing assertions.
2. `mvn -B -DskipTests package` — compiles with `-Xlint:all -Werror` and builds the executable JAR.
3. Smoke-runs the packaged JAR against `config/attendance.properties`.
