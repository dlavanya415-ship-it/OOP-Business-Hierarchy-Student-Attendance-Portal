import { useState } from 'react';
import { Check, Copy, Download, FileCode2 } from 'lucide-react';
import { PROJECT_FILES } from '../portal/projectFiles';

interface FilesViewProps {
  onDownloadZip: () => void;
  downloading: boolean;
}

export function FilesView({ onDownloadZip, downloading }: FilesViewProps) {
  const [selectedPath, setSelectedPath] = useState(
    PROJECT_FILES.find((f) => f.name === 'AttendanceEngine.java')?.path ??
      PROJECT_FILES[0]?.path ??
      '',
  );
  const [copied, setCopied] = useState(false);

  const selectedFile = PROJECT_FILES.find((f) => f.path === selectedPath) ?? PROJECT_FILES[0];

  const handleCopy = async () => {
    if (!selectedFile) return;
    try {
      await navigator.clipboard.writeText(selectedFile.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const totalBytes = PROJECT_FILES.reduce((sum, f) => sum + f.bytes, 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Java 21 Maven Project Files
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {PROJECT_FILES.length} source, config, test, CI, and documentation files ·{' '}
            <span className="font-mono tabular-nums text-slate-900">
              {(totalBytes / 1024).toFixed(1)} KB
            </span>{' '}
            total
          </p>
        </div>
        <button
          type="button"
          onClick={onDownloadZip}
          disabled={downloading}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" />
          {downloading ? 'Preparing ZIP...' : 'Download Project ZIP'}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <aside className="overflow-hidden rounded-lg border border-slate-200 bg-white lg:col-span-4">
          <div className="border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-700">
            Repository Explorer
          </div>
          <div className="max-h-[600px] divide-y divide-slate-100 overflow-y-auto">
            {PROJECT_FILES.map((file) => {
              const active = file.path === selectedFile?.path;
              return (
                <button
                  key={file.path}
                  type="button"
                  onClick={() => {
                    setSelectedPath(file.path);
                    setCopied(false);
                  }}
                  className={`flex w-full items-start gap-2.5 px-4 py-2.5 text-left transition-colors cursor-pointer ${
                    active ? 'bg-blue-50 text-blue-900' : 'hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <FileCode2
                    className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                      active ? 'text-blue-700' : 'text-slate-400'
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-mono text-xs font-medium">{file.name}</div>
                    <div className="truncate text-[11px] text-slate-400">{file.folder || '/'}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        <section className="overflow-hidden rounded-lg border border-slate-200 bg-white lg:col-span-8">
          {selectedFile ? (
            <>
              <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-4 py-2.5">
                <div className="min-w-0 truncate font-mono text-xs text-slate-700">
                  {selectedFile.path}
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-mono text-[11px] tabular-nums text-slate-500">
                    {selectedFile.content.split('\n').length} lines
                  </span>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap cursor-pointer"
                  >
                    {copied ? <Check className="h-3 w-3 text-emerald-700" /> : <Copy className="h-3 w-3" />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>
              <div className="max-h-[600px] overflow-auto bg-slate-950 p-4">
                <pre className="font-mono text-xs leading-relaxed text-slate-100">
                  <code>{selectedFile.content}</code>
                </pre>
              </div>
            </>
          ) : (
            <div className="p-8 text-center text-xs text-slate-500">No project files loaded.</div>
          )}
        </section>
      </div>
    </div>
  );
}
