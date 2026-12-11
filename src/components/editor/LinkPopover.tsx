import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, Check, Link2, Trash2, X } from 'lucide-react';
import { validateSafeUrl } from '../../utils/sanitize';

export interface LinkPopoverProps {
  initialUrl: string;
  hasExistingLink: boolean;
  onApply: (normalizedUrl: string) => void;
  onRemove: () => void;
  onClose: () => void;
}

export const LinkPopover: React.FC<LinkPopoverProps> = ({
  initialUrl,
  hasExistingLink,
  onApply,
  onRemove,
  onClose,
}) => {
  const [urlInput, setUrlInput] = useState(initialUrl);
  const [validationError, setValidationError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setUrlInput(initialUrl);
    setValidationError(null);
  }, [initialUrl]);

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const result = validateSafeUrl(urlInput);
    if (!result.valid || !result.normalizedUrl) {
      setValidationError(result.reason ?? 'Please enter a valid, safe URL.');
      return;
    }
    setValidationError(null);
    onApply(result.normalizedUrl);
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      onClose();
    }
  };

  return (
    <div
      role="dialog"
      aria-label="Insert or edit link"
      onKeyDown={handleKeyDown}
      className="border-b border-slate-200 bg-slate-50/90 px-4 py-3"
    >
      <form
        onSubmit={handleSubmit}
        noValidate
        className="flex flex-col gap-2 sm:flex-row sm:items-center"
      >
        <div className="relative flex-1">
          <label htmlFor="rte-link-url-input" className="sr-only">
            Link URL
          </label>
          <Link2
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
          />
          <input
            ref={inputRef}
            id="rte-link-url-input"
            type="text"
            inputMode="url"
            value={urlInput}
            onChange={(event) => {
              setUrlInput(event.target.value);
              if (validationError) {
                setValidationError(null);
              }
            }}
            placeholder="https://example.com or mailto:team@company.com"
            aria-invalid={Boolean(validationError)}
            aria-describedby={validationError ? 'rte-link-error' : undefined}
            className={`w-full rounded-lg border bg-white py-1.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-colors ${
              validationError
                ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-200'
                : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-100'
            }`}
          />
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Check aria-hidden="true" className="h-3.5 w-3.5" />
            Apply Link
          </button>

          {hasExistingLink && (
            <button
              type="button"
              onClick={onRemove}
              aria-label="Remove link"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 hover:border-rose-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
              Remove
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Close link editor"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200/70 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 transition-colors cursor-pointer"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>
      </form>

      {validationError && (
        <p
          id="rte-link-error"
          role="alert"
          className="mt-2 flex items-center gap-1.5 text-xs font-medium text-rose-700"
        >
          <AlertCircle aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
          <span>{validationError}</span>
        </p>
      )}
    </div>
  );
};
