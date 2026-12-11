# Rich Text Editor Prototype (FE-057)

A standalone, production-quality Rich Text Editor built with **React**, **TypeScript**, **Vite**, **Tailwind CSS** (`@tailwindcss/typography`), **Tiptap**, and **DOMPurify**.

Designed with a calm, uncluttered Notion/Linear-inspired visual system: spacious typography, logically grouped toolbar controls, responsive **Edit / Split / Safe Preview** modes, complete UI state handling, and defense-in-depth XSS protection.

---

## Architecture & Implementation Notes

- **Isolated Reusable Module (`src/components/RichTextEditor.tsx`)**:
  - Supports both **controlled** (`value` + `onChange`) and **uncontrolled** (`initialContent`) patterns without cursor jumps or hydration mismatches.
  - Uses Tiptap v3's `useEditorState` inside `EditorToolbar.tsx` so toolbar active states (`aria-pressed`) and Undo/Redo availability re-render only when selection/mark states change, keeping typing latency low.
  - Disables StarterKit's bundled link extension (`StarterKit.configure({ link: false })`) before registering `@tiptap/extension-link` with strict protocol validation, eliminating duplicate extension warnings.
- **Modular Subcomponents**:
  - `src/components/editor/EditorToolbar.tsx` — Accessible `role="toolbar"` grouped into *Text Style*, *Lists & Quote*, *Link & Code*, and *Undo/Redo* with shortcut tooltips.
  - `src/components/editor/LinkPopover.tsx` — Inline link editor (`Ctrl+K`) with real-time URL validation and remove/cancel controls (no `window.prompt`).
  - `src/components/editor/SafePreviewPane.tsx` — Sanitized HTML preview with an **XSS-Safe Preview** shield indicator and calm empty state.
  - `src/utils/sanitize.ts` — Centralized `DOMPurify` sanitization, URL scheme validation, plain-text extraction, and word/character count utilities.
- **Interactive Demo Shell (`src/App.tsx` & `src/data/mockDatasets.ts`)**:
  - Switch between two realistic sample documents (**Product Release Notes** and **Client Meeting Summary**).
  - Compact **Simulate State** bar for testing `Normal`, `Loading`, `Empty`, `Error` (with working **Try Again** recovery), and `Test XSS Safety`.
  - Collapsible **Developer Usage & Integration Example** card with one-click snippet copy.

---

## Props API (`RichTextEditorProps`)

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `initialContent` | `string` | `undefined` | Initial HTML content for uncontrolled usage. |
| `value` | `string` | `undefined` | Controlled HTML content synced into editor and preview. |
| `onChange` | `(html: string, plainText: string) => void` | `undefined` | Fired whenever content changes with HTML and extracted plain text. |
| `placeholder` | `string` | `'Write something clear and structured…'` | Placeholder displayed when the editor is empty. |
| `isLoading` | `boolean` | `false` | Renders an accessible skeleton loader inside the editor card. |
| `error` | `string \| null` | `null` | Displays an inline `role="alert"` banner inside the editor card. |
| `onRetry` | `() => void` | `undefined` | Renders a **Try Again** button beside the error alert when provided. |
| `disabled` | `boolean` | `false` | Disables editing, toolbar controls, and link insertion (read-only mode). |
| `maxLength` | `number` | `undefined` | Optional plain-text character limit; shows an inline alert when exceeded. |
| `defaultViewMode` | `'edit' \| 'split' \| 'preview'` | `'split'` | Initial view mode of the editor card. |
| `label` | `string` | `undefined` | Accessible document label rendered in the card header and wired via `aria-labelledby`. |
| `className` | `string` | `''` | Optional CSS classes applied to the outer card `<section>`. |

---

## Security & XSS Protection

1. **DOMPurify Sanitization (`sanitizeHtml`)**:
   - All HTML rendered in **Safe Preview** passes through `DOMPurify.sanitize(...)` with a strict allowlist of rich-text tags and attributes.
   - Actively strips `<script>`, `<iframe>`, `<object>`, `<embed>`, `<svg>`, `<style>`, `<img>`, and all inline event handlers (`onerror`, `onload`, `onclick`, `style`).
   - Registers an `afterSanitizeAttributes` hook verifying every `<a href>` against `isSafeUrl()` and enforcing `target="_blank"` + `rel="noopener noreferrer"` on external `http(s)` links.
2. **URL Protocol Guardrails (`validateSafeUrl`)**:
   - Blocks `javascript:`, `data:`, `vbscript:`, `file:`, `blob:`, protocol-relative (`//`), and whitespace/control-character-obfuscated schemes both in the inline Link Popover and via Tiptap's `Link.configure({ isAllowedUri })`.
   - Permits `https:`, `http:`, `mailto:`, `tel:`, relative paths (`/path`), and hash anchors (`#section`).
3. **Graceful Malformed Input Handling**:
   - `null`, `undefined`, and malformed HTML fragments are coerced safely via `normalizeHtmlInput()` and guarded updates without throwing or logging console warnings.

---

## Quick Integration Example

```tsx
import { useState } from 'react';
import { RichTextEditor } from './components/RichTextEditor';

export function DocumentForm() {
  const [content, setContent] = useState('<h1>Draft</h1><p>Start typing…</p>');
  const [error, setError] = useState<string | null>(null);

  return (
    <RichTextEditor
      label="Release Summary"
      value={content}
      onChange={(html, plainText) => {
        setContent(html);
        if (plainText.length <= 2500) setError(null);
      }}
      maxLength={2500}
      defaultViewMode="split"
      error={error}
      onRetry={() => setError(null)}
    />
  );
}
```

---

## Development & Verification Scripts

```bash
# Start local development server (port 3000)
npm run dev

# Type-check with TypeScript
npm run lint

# Run Vitest + React Testing Library test suite
npm test

# Run pure-logic sanitization unit tests via tsx
npx tsx --test src/utils/sanitize.test.ts

# Create production bundle
npm run build
```
