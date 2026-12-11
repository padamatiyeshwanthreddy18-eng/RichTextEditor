import React from 'react';
import { FileText, ShieldCheck } from 'lucide-react';
import { isContentEmpty } from '../../utils/sanitize';

export interface SafePreviewPaneProps {
  sanitizedHtml: string;
}

export const SafePreviewPane: React.FC<SafePreviewPaneProps> = ({ sanitizedHtml }) => {
  const empty = isContentEmpty(sanitizedHtml);

  return (
    <div
      data-testid="safe-preview-pane"
      className="flex min-h-[320px] flex-col bg-slate-50/40"
    >
      <div className="flex min-h-[41px] items-center justify-between border-b border-slate-100 bg-white/70 px-5 py-2">
        <span className="text-xs font-medium text-slate-500">Live Output</span>
        <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 whitespace-nowrap shrink-0">
          <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5" />
          XSS-Safe Preview
        </span>
      </div>

      <div className="flex-1 p-5">
        {empty ? (
          <div
            data-testid="preview-empty-state"
            className="flex h-full min-h-[240px] flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-white/70 px-6 py-10 text-center"
          >
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-400">
              <FileText aria-hidden="true" className="h-5 w-5" />
            </div>
            <p className="text-sm font-semibold text-slate-700">
              Nothing to preview yet
            </p>
            <p className="mt-1 max-w-xs text-xs leading-relaxed text-slate-500">
              Start typing in the editor to see your formatted content sanitized in real time.
            </p>
          </div>
        ) : (
          <div
            data-testid="safe-preview-content"
            className="prose prose-slate editor-prose max-w-none break-words"
            // Safe: sanitizedHtml is strictly sanitized via DOMPurify in RichTextEditor
            dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
          />
        )}
      </div>
    </div>
  );
};
