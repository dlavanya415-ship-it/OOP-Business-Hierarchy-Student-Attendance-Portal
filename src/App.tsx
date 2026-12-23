/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useMemo, useState } from 'react';
import JSZip from 'jszip';
import {
  Activity,
  Download,
  FileCode2,
  FlaskConical,
  GitFork,
  Menu,
  Table2,
  X,
} from 'lucide-react';
import {
  AttendanceConfig,
  AttendanceEngine,
  DEFAULT_CONFIG,
  runEdgeCaseTests,
} from './portal/attendanceModel';
import { PROJECT_FILES } from './portal/projectFiles';
import { OverviewView } from './components/OverviewView';
import { RecordsView } from './components/RecordsView';
import { HierarchyView } from './components/HierarchyView';
import { TestsView } from './components/TestsView';
import { FilesView } from './components/FilesView';

type ViewId = 'overview' | 'records' | 'hierarchy' | 'tests' | 'files';

const NAV_ITEMS: Array<{ id: ViewId; label: string; icon: typeof Activity }> = [
  { id: 'overview', label: 'Overview & Engine', icon: Activity },
  { id: 'records', label: 'Records Explorer', icon: Table2 },
  { id: 'hierarchy', label: 'OOP Hierarchy', icon: GitFork },
  { id: 'tests', label: 'Test Suite', icon: FlaskConical },
  { id: 'files', label: 'Project Files', icon: FileCode2 },
];

const VIEW_TITLES: Record<ViewId, string> = {
  overview: 'Overview & Engine',
  records: 'Records Explorer',
  hierarchy: 'OOP Hierarchy & Sandbox',
  tests: 'Edge-Case Test Suite',
  files: 'Java 21 Project Files',
};

function executePipeline(cfg: AttendanceConfig) {
  const engine = new AttendanceEngine(cfg);

  const t0 = performance.now();
  const records = engine.seedRecords();
  const seedMs = performance.now() - t0;

  const t1 = performance.now();
  const summary = engine.evaluate(records);
  const evaluateMs = performance.now() - t1;

  const t2 = performance.now();
  engine.filter(records, {
    query: 'Computer Science',
    recordType: null,
    compliantOnly: null,
    minPercent: 0,
    maxPercent: 100,
  });
  const filterMs = performance.now() - t2;

  const testResults = runEdgeCaseTests(cfg, records);

  return {
    records,
    summary,
    timings: {
      seedMs,
      evaluateMs,
      filterMs,
      seedBudgetMs: cfg.seedBudgetMs,
      evaluateBudgetMs: cfg.evaluateBudgetMs,
      filterBudgetMs: cfg.filterBudgetMs,
    },
    testResults,
  };
}

export default function App() {
  const [activeView, setActiveView] = useState<ViewId>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [config, setConfig] = useState<AttendanceConfig>(DEFAULT_CONFIG);
  const [runVersion, setRunVersion] = useState(0);
  const [recordsQuery, setRecordsQuery] = useState('');
  const [downloadingZip, setDownloadingZip] = useState(false);
  const [zipError, setZipError] = useState<string | null>(null);

  const pipeline = useMemo(() => {
    void runVersion;
    return executePipeline(config);
  }, [config, runVersion]);

  const [manualTests, setManualTests] = useState<ReturnType<typeof runEdgeCaseTests> | null>(null);
  const currentTests = manualTests ?? pipeline.testResults;

  const handleApplyConfig = useCallback((next: AttendanceConfig) => {
    setConfig(next);
    setManualTests(null);
    setRunVersion((v) => v + 1);
  }, []);

  const handleRerun = useCallback(() => {
    setManualTests(null);
    setRunVersion((v) => v + 1);
  }, []);

  const handleRerunTests = useCallback(() => {
    setManualTests(runEdgeCaseTests(config, pipeline.records));
  }, [config, pipeline.records]);

  const handleOpenRecords = useCallback((query = '') => {
    setRecordsQuery(query);
    setActiveView('records');
  }, []);

  const handleDownloadZip = useCallback(async () => {
    setDownloadingZip(true);
    setZipError(null);
    try {
      const zip = new JSZip();
      for (const file of PROJECT_FILES) {
        zip.file(file.path, file.content, {
          unixPermissions: file.path.endsWith('.sh') ? '755' : '644',
        });
      }
      const blob = await zip.generateAsync({ type: 'blob', platform: 'UNIX' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'student-attendance-portal-java21.zip';
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setZipError('Could not generate the ZIP archive. Please copy individual files from Project Files.');
    } finally {
      setDownloadingZip(false);
    }
  }, []);

  const passedTests = currentTests.filter((t) => t.passed).length;

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden w-62 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="flex h-15 items-center border-b border-slate-200 px-5">
          <span className="text-sm font-bold tracking-tight text-slate-900 whitespace-nowrap">
            Student Attendance Portal
          </span>
        </div>

        <nav className="flex-1 space-y-0.5 p-3" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                className={`flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-blue-50 text-blue-800'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-blue-700' : 'text-slate-400'}`} />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 p-4 text-xs text-slate-500">
          <div className="font-medium text-slate-700">Java 21 · Maven · JUnit 5</div>
          <div className="mt-1 font-mono tabular-nums text-[11px] text-slate-500">
            {pipeline.summary.totalRecords.toLocaleString()} records · {passedTests}/{currentTests.length} tests
          </div>
          <div className="mt-1 text-[11px] text-slate-400">
            {PROJECT_FILES.length} repository files bundled
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-slate-900/40 lg:hidden"
          onClick={() => setMobileNavOpen(false)}
        >
          <aside
            className="flex h-full w-64 flex-col border-r border-slate-200 bg-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex h-15 items-center justify-between border-b border-slate-200 px-5">
              <span className="text-sm font-bold tracking-tight text-slate-900 whitespace-nowrap">
                Student Attendance Portal
              </span>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close navigation"
                className="rounded p-1 text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="flex-1 space-y-0.5 p-3">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveView(item.id);
                      setMobileNavOpen(false);
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-md px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-blue-50 text-blue-800'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-blue-700' : 'text-slate-400'}`} />
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-15 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation"
              className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-xs text-slate-500 whitespace-nowrap">
              <span className="hidden sm:inline">Attendance Portal</span>
              <span className="hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="truncate font-semibold text-slate-900">
                {VIEW_TITLES[activeView]}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleDownloadZip}
            disabled={downloadingZip}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            {downloadingZip ? 'Exporting...' : 'Download Java ZIP'}
          </button>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {zipError && (
            <div
              role="alert"
              className="mb-5 rounded-md border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-800"
            >
              {zipError}
            </div>
          )}

          {activeView === 'overview' && (
            <OverviewView
              config={config}
              summary={pipeline.summary}
              timings={pipeline.timings}
              onApplyConfig={handleApplyConfig}
              onRerun={handleRerun}
              onOpenRecords={handleOpenRecords}
            />
          )}

          {activeView === 'records' && (
            <RecordsView
              config={config}
              records={pipeline.records}
              initialQuery={recordsQuery}
            />
          )}

          {activeView === 'hierarchy' && <HierarchyView config={config} />}

          {activeView === 'tests' && (
            <TestsView results={currentTests} onRerunTests={handleRerunTests} />
          )}

          {activeView === 'files' && (
            <FilesView onDownloadZip={handleDownloadZip} downloading={downloadingZip} />
          )}
        </main>
      </div>
    </div>
  );
}
