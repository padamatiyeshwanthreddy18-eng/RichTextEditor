import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Link from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import { AlertCircle, Columns2, Eye, PencilLine, RotateCcw } from 'lucide-react';
import {
  countWords,
  extractPlainText,
  isSafeUrl,
  normalizeHtmlInput,
  sanitizeHtml,
} from '../utils/sanitize';
import { EditorToolbar } from './editor/EditorToolbar';
import { LinkPopover } from './editor/LinkPopover';
import { SafePreviewPane } from './editor/SafePreviewPane';

export type EditorViewMode = 'edit' | 'split' | 'preview';

export interface RichTextEditorProps {
  /** Initial HTML content for uncontrolled usage */
  initialContent?: string;
  /** Controlled HTML value */
  value?: string;
  /** Callback fired whenever document content changes */
  onChange?: (html: string, plainText: string) => void;
  /** Placeholder shown when the editor is empty */
  placeholder?: string;
  /** Shows a smooth skeleton loader inside the editor card */
  isLoading?: boolean;
  /** Displays an inline error alert banner when set */
  error?: string | null;
  /** Optional retry action rendered alongside the error alert */
  onRetry?: () => void;
  /** Disables editing and toolbar controls */
  disabled?: boolean;
  /** Maximum allowed plain-text characters; displays alert when exceeded */
  maxLength?: number;
  /** Initial layout mode: 'edit', 'split', or 'preview' */
  defaultViewMode?: EditorViewMode;
  /** Accessible label rendered above the editor card header */
  label?: string;
  /** Optional wrapper classes */
  className?: string;
}

const VIEW_MODES: { id: EditorViewMode; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'edit', label: 'Edit', icon: PencilLine },
  { id: 'split', label: 'Split', icon: Columns2 },
  { id: 'preview', label: 'Safe Preview', icon: Eye },
];

export const RichTextEditor: React.FC<RichTextEditorProps> = ({
  initialContent,
  value,
  onChange,
  placeholder = 'Write something clear and structured…',
  isLoading = false,
  error = null,
  onRetry,
  disabled = false,
  maxLength,
  defaultViewMode = 'split',
  label,
  className = '',
}) => {
  const isControlled = value !== undefined;
  const labelId = useId();

  const initialNormalized = normalizeHtmlInput(isControlled ? value : initialContent);
  const [viewMode, setViewMode] = useState<EditorViewMode>(defaultViewMode);
  const [rawHtml, setRawHtml] = useState<string>(initialNormalized);
  const [isLinkOpen, setIsLinkOpen] = useState(false);
  const [linkInitialUrl, setLinkInitialUrl] = useState('');

  // Track last HTML emitted by Tiptap so controlled value updates don't reset cursor
  const lastEmittedHtmlRef = useRef<string>(initialNormalized);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  // Keep latest placeholder in sync
  const extensions = useMemo(
    () => [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        link: false,
      }),
      Link.configure({
        openOnClick: false,
        autolink: true,
        defaultProtocol: 'https',
        protocols: ['http', 'https', 'mailto', 'tel'],
        isAllowedUri: (url) => isSafeUrl(url),
        HTMLAttributes: {
          rel: 'noopener noreferrer',
          target: '_blank',
        },
      }),
      Placeholder.configure({
        placeholder,
      }),
    ],
    [placeholder]
  );

  const editor = useEditor({
    extensions,
    content: initialNormalized,
    editable: !disabled && !isLoading,
    editorProps: {
      attributes: {
        class: 'prose prose-slate editor-prose max-w-none focus:outline-none',
        role: 'textbox',
        'aria-multiline': 'true',
        ...(label ? { 'aria-labelledby': labelId } : { 'aria-label': 'Rich text editor' }),
      },
      handleKeyDown: (_view, event) => {
        if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
          event.preventDefault();
          if (!disabled && !isLoading) {
            setIsLinkOpen(true);
          }
          return true;
        }
        return false;
      },
    },
    onUpdate: ({ editor: activeEditor }) => {
      const nextHtml = activeEditor.getHTML();
      const nextPlainText = activeEditor.getText();
      lastEmittedHtmlRef.current = nextHtml;
      setRawHtml(nextHtml);
      onChangeRef.current?.(nextHtml, nextPlainText);
    },
  });

  // Sync editable state whenever disabled or isLoading changes (emitUpdate = false)
  useEffect(() => {
    if (!editor) return;
    editor.setEditable(!disabled && !isLoading, false);
    if (disabled || isLoading) {
      setIsLinkOpen(false);
    }
  }, [editor, disabled, isLoading]);

  // Sync controlled value changes into Tiptap and preview state safely
  useEffect(() => {
    if (!isControlled) return;
    const normalized = normalizeHtmlInput(value);
    setRawHtml(normalized);

    if (!editor) return;
    if (normalized === lastEmittedHtmlRef.current) return;

    try {
      const currentEditorHtml = editor.getHTML();
      if (normalized !== currentEditorHtml) {
        editor.commands.setContent(normalized, { emitUpdate: false });
      }
      lastEmittedHtmlRef.current = editor.getHTML();
    } catch {
      // Safely fall back to empty content if severely malformed input causes a parse issue
      editor.commands.setContent('', { emitUpdate: false });
      lastEmittedHtmlRef.current = editor.getHTML();
    }
  }, [editor, isControlled, value]);

  // Sync initialUrl whenever link popover opens
  useEffect(() => {
    if (!isLinkOpen || !editor) return;
    const currentHref = editor.getAttributes('link').href;
    setLinkInitialUrl(typeof currentHref === 'string' ? currentHref : '');
  }, [isLinkOpen, editor]);

  const handleToggleLink = useCallback(() => {
    if (!editor || disabled) return;
    setIsLinkOpen((prev) => !prev);
  }, [editor, disabled]);

  const handleApplyLink = useCallback(
    (normalizedUrl: string) => {
      if (!editor) return;
      const { from, to } = editor.state.selection;
      if (from === to && !editor.isActive('link')) {
        // Insert link text when cursor has no selection
        editor
          .chain()
          .focus()
          .insertContent({
            type: 'text',
            text: normalizedUrl,
            marks: [{ type: 'link', attrs: { href: normalizedUrl } }],
          })
          .run();
      } else {
        editor
          .chain()
          .focus()
          .extendMarkRange('link')
          .setLink({ href: normalizedUrl })
          .run();
      }
      setIsLinkOpen(false);
    },
    [editor]
  );

  const handleRemoveLink = useCallback(() => {
    if (!editor) return;
    editor.chain().focus().extendMarkRange('link').unsetLink().run();
    setIsLinkOpen(false);
  }, [editor]);

  const sanitizedPreviewHtml = useMemo(() => sanitizeHtml(rawHtml), [rawHtml]);
  const plainText = useMemo(() => extractPlainText(sanitizedPreviewHtml), [sanitizedPreviewHtml]);
  const charCount = plainText.length;
  const wordCount = useMemo(() => countWords(plainText), [plainText]);

  const isMaxLengthExceeded = typeof maxLength === 'number' && maxLength > 0 && charCount > maxLength;
  const activeErrorMessage = error?.trim()
    ? error.trim()
    : isMaxLengthExceeded
      ? `Content exceeds the ${maxLength.toLocaleString()} character limit by ${(charCount - maxLength).toLocaleString()} characters.`
      : null;

  const showEditorPane = viewMode === 'edit' || viewMode === 'split';
  const showPreviewPane = viewMode === 'preview' || viewMode === 'split';

  return (
    <section
      className={`overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs ${className}`}
      aria-busy={isLoading || undefined}
    >
      {/* Top Card Header: Document Label + Mode Switcher */}
      <div className="flex flex-col gap-2.5 border-b border-slate-200 bg-slate-50/70 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="min-w-0 flex-1">
          {label ? (
            <h2
              id={labelId}
              className="text-sm font-semibold text-slate-900 sm:truncate"
            >
              {label}
            </h2>
          ) : (
            <span className="text-sm font-semibold text-slate-900">Document Editor</span>
          )}
        </div>

        {/* Mode Switcher: Edit | Split | Safe Preview */}
        <div
          role="group"
          aria-label="Editor view mode"
          className="inline-flex items-center gap-0.5 rounded-lg border border-slate-200 bg-slate-100/90 p-0.5 shrink-0"
        >
          {VIEW_MODES.map(({ id, label: modeLabel, icon: Icon }) => {
            const active = viewMode === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setViewMode(id)}
                aria-pressed={active}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-all duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                  active
                    ? 'cursor-default bg-white text-indigo-700 shadow-2xs ring-1 ring-slate-200/80'
                    : 'cursor-pointer text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon aria-hidden="true" className="h-3.5 w-3.5" />
                <span>{modeLabel}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Inline Error / MaxLength Alert Banner */}
      {activeErrorMessage && !isLoading && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 border-b border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 sm:px-5"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle
              aria-hidden="true"
              className="mt-0.5 h-4 w-4 shrink-0 text-rose-600"
            />
            <span className="leading-snug font-medium">{activeErrorMessage}</span>
          </div>

          {error && onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1.5 rounded-md border border-rose-300 bg-white px-3 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
              Try Again
            </button>
          )}
        </div>
      )}

      {/* Loading Skeleton State */}
      {isLoading ? (
        <div
          data-testid="editor-loading-skeleton"
          role="status"
          aria-label="Loading editor content"
          className="animate-pulse motion-reduce:animate-none"
        >
          {/* Toolbar skeleton */}
          <div className="flex items-center gap-2 border-b border-slate-200 px-4 py-2.5">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div key={idx} className="h-7 w-7 rounded-md bg-slate-100" />
            ))}
          </div>

          {/* Content panes skeleton */}
          <div
            className={`grid ${
              viewMode === 'split'
                ? 'grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200'
                : 'grid-cols-1'
            }`}
          >
            <div className="space-y-4 p-5 min-h-[320px]">
              <div className="h-7 w-2/3 rounded-md bg-slate-200/80" />
              <div className="space-y-2.5">
                <div className="h-4 w-full rounded bg-slate-100" />
                <div className="h-4 w-11/12 rounded bg-slate-100" />
                <div className="h-4 w-4/5 rounded bg-slate-100" />
              </div>
              <div className="pt-2 space-y-2.5">
                <div className="h-5 w-1/3 rounded bg-slate-200/70" />
                <div className="h-4 w-5/6 rounded bg-slate-100" />
                <div className="h-4 w-3/4 rounded bg-slate-100" />
              </div>
            </div>

            {viewMode === 'split' && (
              <div className="space-y-4 bg-slate-50/40 p-5 min-h-[320px]">
                <div className="flex items-center justify-between">
                  <div className="h-4 w-20 rounded bg-slate-200/70" />
                  <div className="h-5 w-28 rounded bg-slate-200/60" />
                </div>
                <div className="h-7 w-3/5 rounded-md bg-slate-200/70" />
                <div className="space-y-2.5">
                  <div className="h-4 w-full rounded bg-slate-100" />
                  <div className="h-4 w-5/6 rounded bg-slate-100" />
                  <div className="h-4 w-2/3 rounded bg-slate-100" />
                </div>
              </div>
            )}
          </div>
          <span className="sr-only">Loading document content…</span>
        </div>
      ) : (
        <>
          {/* Formatting Toolbar (shown when editor pane is visible) */}
          {showEditorPane && (
            <EditorToolbar
              editor={editor}
              disabled={disabled}
              isLinkOpen={isLinkOpen}
              onToggleLink={handleToggleLink}
              toolbarLabel={label ? `${label} formatting toolbar` : 'Text formatting toolbar'}
            />
          )}

          {/* Inline Link Popover */}
          {showEditorPane && isLinkOpen && !disabled && (
            <LinkPopover
              initialUrl={linkInitialUrl}
              hasExistingLink={Boolean(editor?.isActive('link'))}
              onApply={handleApplyLink}
              onRemove={handleRemoveLink}
              onClose={() => {
                setIsLinkOpen(false);
                editor?.chain().focus().run();
              }}
            />
          )}

          {/* Main Workspace Grid (Edit | Split | Preview) */}
          <div
            className={`grid ${
              viewMode === 'split'
                ? 'grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200'
                : 'grid-cols-1'
            }`}
          >
            {showEditorPane && (
              <div
                data-testid="editor-write-pane"
                onClick={() => {
                  if (!disabled && editor && !editor.isFocused) {
                    editor.commands.focus();
                  }
                }}
                className={`flex min-h-[320px] flex-col transition-colors ${
                  disabled ? 'cursor-not-allowed bg-slate-50/70 opacity-75' : 'bg-white'
                }`}
              >
                {viewMode === 'split' && (
                  <div className="flex min-h-[41px] items-center justify-between border-b border-slate-100 bg-white/70 px-5 py-2">
                    <span className="text-xs font-medium text-slate-500">Editor</span>
                    <span className="text-xs text-slate-400">Rich Text</span>
                  </div>
                )}
                <div className="flex-1 p-5">
                  <EditorContent editor={editor} />
                </div>
              </div>
            )}

            {showPreviewPane && <SafePreviewPane sanitizedHtml={sanitizedPreviewHtml} />}
          </div>
        </>
      )}

      {/* Subtle Footer Bar with Word / Character Count */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50/70 px-4 py-2 text-xs text-slate-500 sm:px-5">
        <div className="flex items-center gap-2 tabular-nums">
          <span>
            {wordCount.toLocaleString()} {wordCount === 1 ? 'word' : 'words'}
          </span>
          <span aria-hidden="true">·</span>
          <span
            className={
              isMaxLengthExceeded ? 'font-semibold text-rose-700' : 'text-slate-500'
            }
          >
            {charCount.toLocaleString()}
            {typeof maxLength === 'number' && maxLength > 0
              ? ` / ${maxLength.toLocaleString()} chars`
              : ` ${charCount === 1 ? 'character' : 'characters'}`}
          </span>
        </div>

        <div className="flex items-center gap-2 text-slate-500">
          {disabled && <span className="font-medium text-slate-600">Read-only</span>}
          <span className="hidden sm:inline">Shortcuts: Ctrl+B, Ctrl+I, Ctrl+K</span>
        </div>
      </div>
    </section>
  );
};

export default RichTextEditor;
