import { useCallback, useMemo, useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { RichTextEditor } from './components/RichTextEditor';
import { DeveloperUsageCard } from './components/DeveloperUsageCard';
import {
  SAMPLE_DOCUMENTS,
  type SampleDocument,
  XSS_TEST_PAYLOAD,
} from './data/mockDatasets';
import { isContentEmpty } from './utils/sanitize';

type SimulatedState = 'normal' | 'loading' | 'empty' | 'error' | 'xss';

const SIMULATED_STATES: { id: SimulatedState; label: string }[] = [
  { id: 'normal', label: 'Normal' },
  { id: 'loading', label: 'Loading' },
  { id: 'empty', label: 'Empty' },
  { id: 'error', label: 'Error' },
  { id: 'xss', label: 'Test XSS Safety' },
];

export default function App() {
  const [activeDocId, setActiveDocId] = useState<SampleDocument['id']>('release-notes');
  const [docContents, setDocContents] = useState<Record<SampleDocument['id'], string>>(() => ({
    'release-notes': SAMPLE_DOCUMENTS[0].content,
    'meeting-summary': SAMPLE_DOCUMENTS[1].content,
  }));
  const [simState, setSimState] = useState<SimulatedState>('normal');
  const [xssContent, setXssContent] = useState<string>(XSS_TEST_PAYLOAD);

  const activeDoc = useMemo(
    () => SAMPLE_DOCUMENTS.find((doc) => doc.id === activeDocId) ?? SAMPLE_DOCUMENTS[0],
    [activeDocId]
  );

  const handleSelectDocument = useCallback((docId: SampleDocument['id']) => {
    setActiveDocId(docId);
    setSimState('normal');
  }, []);

  const handleSelectSimState = useCallback((nextState: SimulatedState) => {
    setSimState(nextState);
    if (nextState === 'xss') {
      setXssContent(XSS_TEST_PAYLOAD);
    }
  }, []);

  const handleEditorChange = useCallback(
    (html: string) => {
      if (simState === 'xss') {
        setXssContent(html);
        return;
      }
      if (simState === 'empty') {
        if (isContentEmpty(html)) {
          return;
        }
        setSimState('normal');
      }
      setDocContents((prev) => ({
        ...prev,
        [activeDocId]: html,
      }));
    },
    [activeDocId, simState]
  );

  const handleRetry = useCallback(() => {
    setSimState('normal');
  }, []);

  const editorValue = useMemo(() => {
    if (simState === 'empty') return '';
    if (simState === 'xss') return xssContent;
    return docContents[activeDocId] ?? '';
  }, [activeDocId, docContents, simState, xssContent]);

  const editorError =
    simState === 'error'
      ? 'Could not sync changes with the document service. Your draft is preserved locally.'
      : null;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Slim Top Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <h1 className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            Rich Text Editor
          </h1>

          {/* Sample Document Switcher */}
          <nav
            aria-label="Sample documents"
            className="flex flex-wrap items-center gap-2"
          >
            {SAMPLE_DOCUMENTS.map((doc) => {
              const isSelected = doc.id === activeDocId && simState !== 'xss';
              return (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => handleSelectDocument(doc.id)}
                  aria-pressed={isSelected}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 cursor-pointer ${
                    isSelected
                      ? 'bg-indigo-600 text-white shadow-2xs'
                      : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  {doc.title}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-5xl space-y-5 px-4 py-6 sm:px-6 sm:py-8">
        {/* Compact Simulate State Control Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-500 whitespace-nowrap">
              Simulate State
            </span>
            <div
              role="group"
              aria-label="Simulate editor state"
              className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-white p-1"
            >
              {SIMULATED_STATES.map(({ id, label }) => {
                const active = simState === id;
                const isXss = id === 'xss';
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleSelectSimState(id)}
                    aria-pressed={active}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 cursor-pointer ${
                      active
                        ? isXss
                          ? 'bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-200'
                          : 'bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-200'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    {isXss && <ShieldAlert aria-hidden="true" className="h-3.5 w-3.5" />}
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <p className="text-xs text-slate-500">
            {simState === 'xss'
              ? 'Injected script & onerror payload stripped in Safe Preview'
              : `${activeDoc.subtitle} · ${activeDoc.updatedAt}`}
          </p>
        </div>

        {simState === 'xss' && (
          <div className="flex flex-col gap-1 rounded-lg border border-emerald-200 bg-emerald-50/70 px-4 py-2.5 text-xs text-emerald-900 sm:flex-row sm:items-center sm:gap-2">
            <span className="font-semibold whitespace-nowrap shrink-0">
              Injected raw HTML:
            </span>
            <code className="overflow-x-auto font-mono text-[11px] text-emerald-800 whitespace-nowrap">
              {XSS_TEST_PAYLOAD}
            </code>
          </div>
        )}

        {/* Standalone Reusable RichTextEditor Card */}
        <RichTextEditor
          label={simState === 'xss' ? 'XSS Sanitization Verification' : activeDoc.title}
          value={editorValue}
          onChange={handleEditorChange}
          placeholder="Start writing release notes, meeting summaries, or documentation…"
          isLoading={simState === 'loading'}
          error={editorError}
          onRetry={handleRetry}
          maxLength={2500}
          defaultViewMode="split"
        />

        {/* Collapsible Developer Usage & Integration Example */}
        <DeveloperUsageCard />
      </main>
    </div>
  );
}
