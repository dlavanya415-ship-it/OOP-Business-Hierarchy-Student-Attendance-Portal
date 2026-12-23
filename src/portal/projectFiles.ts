export interface ProjectFileEntry {
  path: string;
  name: string;
  folder: string;
  language: string;
  content: string;
  bytes: number;
}

const javaModules = import.meta.glob('../../java-attendance-portal/**/*', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const workflowModules = import.meta.glob('../../.github/workflows/*.yml', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

function detectLanguage(path: string): string {
  if (path.endsWith('.java')) return 'java';
  if (path.endsWith('.xml')) return 'xml';
  if (path.endsWith('.properties')) return 'properties';
  if (path.endsWith('.yml') || path.endsWith('.yaml')) return 'yaml';
  if (path.endsWith('.sh')) return 'bash';
  if (path.endsWith('.md')) return 'markdown';
  return 'text';
}

function normalizeEntries(): ProjectFileEntry[] {
  const entries: ProjectFileEntry[] = [];

  for (const [rawPath, content] of Object.entries(javaModules)) {
    const cleanPath = rawPath.replace(/^\.\.\/\.\.\//, '');
    const parts = cleanPath.split('/');
    const name = parts[parts.length - 1];
    const folder = parts.slice(0, -1).join('/');
    entries.push({
      path: cleanPath,
      name,
      folder,
      language: detectLanguage(cleanPath),
      content,
      bytes: new TextEncoder().encode(content).length,
    });
  }

  for (const [rawPath, content] of Object.entries(workflowModules)) {
    const cleanPath = rawPath.replace(/^\.\.\/\.\.\//, '');
    const parts = cleanPath.split('/');
    const name = parts[parts.length - 1];
    const folder = parts.slice(0, -1).join('/');
    entries.push({
      path: cleanPath,
      name,
      folder,
      language: detectLanguage(cleanPath),
      content,
      bytes: new TextEncoder().encode(content).length,
    });
  }

  return entries.sort((a, b) => a.path.localeCompare(b.path));
}

export const PROJECT_FILES: ProjectFileEntry[] = normalizeEntries();
