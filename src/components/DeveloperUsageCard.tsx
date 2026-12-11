import React, { useState } from 'react';
import { Check, ChevronDown, Code2, Copy } from 'lucide-react';

const INTEGRATION_SNIPPET = `import { useState } from 'react';
import { RichTextEditor } from './components/RichTextEditor';

export function ReleaseNotesForm() {
  const [content, setContent] = useState('<h1>Release Notes</h1><p>Start writing...</p>');
  const [error, setError] = useState<string | null>(null);

  return (
    <RichTextEditor
      label="Product Release Notes"
      value={content}
      onChange={(html, plainText) => {
        setContent(html);
        if (plainText.length <= 2500) setError(null);
      }}
      placeholder="Write your update..."
      maxLength={2500}
      defaultViewMode="split"
      error={error}
      onRetry={() => setError(null)}
    />
  );
}`;

export const DeveloperUsageCard: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(INTEGRATION_SNIPPET);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable in restricted contexts; fail silently
    }
  };

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-controls="developer-usage-panel"
        className="flex w-full items-center justify-between gap-4 px-5 py-3.5 text-left hover:bg-slate-50/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500 transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <Code2 aria-hidden="true" className="h-4 w-4 text-indigo-600 shrink-0" />
          <span className="text-sm font-semibold text-slate-900">
            Developer Usage &amp; Integration Example
          </span>
        </div>
        <ChevronDown
          aria-hidden="true"
          className={`h-4 w-4 text-slate-500 transition-transform duration-150 shrink-0 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div
          id="developer-usage-panel"
          className="border-t border-slate-200 bg-slate-50/60 px-5 py-4"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-slate-600">
              Import <code className="rounded bg-slate-200/70 px-1.5 py-0.5 font-mono text-slate-800">RichTextEditor</code> as a standalone controlled or uncontrolled component.
            </p>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check aria-hidden="true" className="h-3.5 w-3.5 text-emerald-600" />
                  Copied
                </>
              ) : (
                <>
                  <Copy aria-hidden="true" className="h-3.5 w-3.5 text-slate-500" />
                  Copy Snippet
                </>
              )}
            </button>
          </div>

          <pre className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-900 p-4 font-mono text-xs leading-relaxed text-slate-100">
            <code>{INTEGRATION_SNIPPET}</code>
          </pre>
        </div>
      )}
    </section>
  );
};
