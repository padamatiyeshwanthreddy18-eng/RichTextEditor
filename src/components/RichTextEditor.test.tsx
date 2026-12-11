import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RichTextEditor } from './RichTextEditor';
import App from '../App';
import { SAMPLE_DOCUMENTS, XSS_TEST_PAYLOAD } from '../data/mockDatasets';

describe('RichTextEditor Component & Demo Shell', () => {
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>;
  let consoleWarnSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    expect(consoleErrorSpy).not.toHaveBeenCalled();
    expect(consoleWarnSpy).not.toHaveBeenCalled();
    consoleErrorSpy.mockRestore();
    consoleWarnSpy.mockRestore();
  });

  it('renders cleanly with sample dataset content and XSS-Safe Preview badge', () => {
    const doc = SAMPLE_DOCUMENTS[0];
    render(
      <RichTextEditor
        label={doc.title}
        initialContent={doc.content}
        defaultViewMode="split"
      />
    );

    expect(screen.getByRole('heading', { name: doc.title })).toBeInTheDocument();
    expect(screen.getByText('XSS-Safe Preview')).toBeInTheDocument();

    const preview = screen.getByTestId('safe-preview-content');
    expect(
      within(preview).getByText(/Release 2.4 — Workspace Editor & Security Hardening/i)
    ).toBeInTheDocument();
    expect(within(preview).getByRole('link', { name: 'tiptap.dev/docs' })).toHaveAttribute(
      'rel',
      'noopener noreferrer'
    );
  });

  it('applies toolbar formatting actions and switches between Edit, Split, and Safe Preview modes', async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();

    render(
      <RichTextEditor
        label="Formatting Test"
        initialContent="<p>Hello world</p>"
        onChange={handleChange}
        defaultViewMode="split"
      />
    );

    const h1Button = screen.getByRole('button', { name: 'Heading 1' });
    expect(h1Button).toHaveAttribute('aria-pressed', 'false');

    await user.click(h1Button);

    await waitFor(() => {
      expect(h1Button).toHaveAttribute('aria-pressed', 'true');
    });
    expect(handleChange).toHaveBeenCalled();
    const lastHtml = handleChange.mock.calls.at(-1)?.[0] as string;
    expect(lastHtml).toContain('<h1>');

    // Toggle Bullet List & Blockquote
    const bulletButton = screen.getByRole('button', { name: 'Bullet list' });
    await user.click(bulletButton);
    await waitFor(() => {
      expect(bulletButton).toHaveAttribute('aria-pressed', 'true');
    });

    const quoteButton = screen.getByRole('button', { name: 'Blockquote' });
    await user.click(quoteButton);
    await waitFor(() => {
      expect(quoteButton).toHaveAttribute('aria-pressed', 'true');
    });

    // Clear Formatting resets active block styles
    await user.click(screen.getByRole('button', { name: 'Clear formatting' }));
    await waitFor(() => {
      expect(quoteButton).toHaveAttribute('aria-pressed', 'false');
    });

    // Undo restores previous formatting state
    const undoButton = screen.getByRole('button', { name: 'Undo' });
    expect(undoButton).not.toBeDisabled();
    await user.click(undoButton);

    // Switch view modes: Preview -> Edit -> Split
    await user.click(screen.getByRole('button', { name: 'Safe Preview' }));
    expect(screen.queryByTestId('editor-write-pane')).not.toBeInTheDocument();
    expect(screen.getByTestId('safe-preview-pane')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Edit' }));
    expect(screen.getByTestId('editor-write-pane')).toBeInTheDocument();
    expect(screen.queryByTestId('safe-preview-pane')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Split' }));
    expect(screen.getByTestId('editor-write-pane')).toBeInTheDocument();
    expect(screen.getByTestId('safe-preview-pane')).toBeInTheDocument();
  });

  it('blocks unsafe javascript: and data: links in the Link popover and allows valid https URLs', async () => {
    const user = userEvent.setup();
    render(
      <RichTextEditor
        label="Link Guard Test"
        initialContent="<p>Check our docs</p>"
        defaultViewMode="split"
      />
    );

    await user.click(screen.getByRole('button', { name: 'Insert or edit link' }));
    const urlInput = screen.getByLabelText('Link URL');

    // Attempt javascript: protocol
    await user.type(urlInput, 'javascript:alert(1)');
    await user.click(screen.getByRole('button', { name: 'Apply Link' }));
    expect(screen.getByRole('alert')).toHaveTextContent(/unsafe link protocol blocked/i);

    // Attempt data: protocol
    await user.clear(urlInput);
    await user.type(urlInput, 'data:text/html,<script>alert(1)</script>');
    await user.click(screen.getByRole('button', { name: 'Apply Link' }));
    expect(screen.getByRole('alert')).toHaveTextContent(/unsafe link protocol blocked/i);

    // Apply a valid https URL
    await user.clear(urlInput);
    await user.type(urlInput, 'https://example.com/docs');
    await user.click(screen.getByRole('button', { name: 'Apply Link' }));

    expect(screen.queryByRole('dialog', { name: 'Insert or edit link' })).not.toBeInTheDocument();
    const preview = screen.getByTestId('safe-preview-content');
    const safeLink = within(preview).getByRole('link', { name: 'https://example.com/docs' });
    expect(safeLink).toHaveAttribute('href', 'https://example.com/docs');
    expect(safeLink).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('strips XSS payloads (script, iframe, onerror, onload, javascript: href) via DOMPurify in Safe Preview', () => {
    const complexXssPayload =
      `${XSS_TEST_PAYLOAD}` +
      `<iframe src="https://evil.example/embed"></iframe>` +
      `<p onload="alert(2)"><a href="javascript:alert(3)">Unsafe Link</a></p>`;

    render(
      <RichTextEditor
        label="Security Verification"
        value={complexXssPayload}
        defaultViewMode="preview"
      />
    );

    const preview = screen.getByTestId('safe-preview-content');
    expect(preview.querySelector('script')).toBeNull();
    expect(preview.querySelector('iframe')).toBeNull();
    expect(preview.querySelector('img')).toBeNull();
    expect(preview.querySelector('[onerror]')).toBeNull();
    expect(preview.querySelector('[onload]')).toBeNull();

    const unsafeAnchor = within(preview).getByText('Unsafe Link');
    expect(unsafeAnchor.getAttribute('href')).toBeNull();

    expect(within(preview).getByText('Safe text')).toBeInTheDocument();
    expect(within(preview).getByText(/still renders cleanly\./i)).toBeInTheDocument();
  });

  it('renders Loading, Empty, Error (with Retry), Disabled, and MaxLength exceeded states cleanly', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();

    const { rerender } = render(
      <RichTextEditor label="State Test" isLoading defaultViewMode="split" />
    );
    expect(screen.getByTestId('editor-loading-skeleton')).toBeInTheDocument();

    // Empty state
    rerender(
      <RichTextEditor
        label="State Test"
        value=""
        isLoading={false}
        defaultViewMode="split"
      />
    );
    expect(screen.getByTestId('preview-empty-state')).toHaveTextContent(
      /nothing to preview yet/i
    );

    // Error state with Try Again action
    rerender(
      <RichTextEditor
        label="State Test"
        value="<p>Draft content</p>"
        error="Failed to save changes."
        onRetry={onRetry}
        defaultViewMode="split"
      />
    );
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Failed to save changes.');
    await user.click(screen.getByRole('button', { name: 'Try Again' }));
    expect(onRetry).toHaveBeenCalledTimes(1);

    // MaxLength exceeded invalid input state
    rerender(
      <RichTextEditor
        label="State Test"
        value="<p>This sentence clearly exceeds twenty characters.</p>"
        maxLength={20}
        defaultViewMode="split"
      />
    );
    expect(screen.getByRole('alert')).toHaveTextContent(/exceeds the 20 character limit/i);

    // Disabled state disables toolbar buttons
    rerender(
      <RichTextEditor
        label="State Test"
        value="<p>Locked document</p>"
        disabled
        defaultViewMode="split"
      />
    );
    expect(screen.getByRole('button', { name: 'Bold' })).toBeDisabled();
    expect(screen.getByText('Read-only')).toBeInTheDocument();
  });

  it('provides full toolbar accessibility attributes (role, aria-label, aria-pressed)', () => {
    render(
      <RichTextEditor
        label="Accessibility Doc"
        initialContent="<p>Accessible content</p>"
        defaultViewMode="split"
      />
    );

    const toolbar = screen.getByRole('toolbar', {
      name: 'Accessibility Doc formatting toolbar',
    });
    const buttons = within(toolbar).getAllByRole('button');
    expect(buttons.length).toBe(13);

    for (const button of buttons) {
      expect(button).toHaveAttribute('aria-label');
      expect(button.getAttribute('aria-label')?.trim().length).toBeGreaterThan(0);
      expect(button).toHaveAttribute('aria-pressed');
    }
  });

  it('safely handles null, undefined, and malformed HTML without console errors', () => {
    const { rerender } = render(
      <RichTextEditor
        label="Edge Case Test"
        value={undefined}
        initialContent={null as unknown as string}
        defaultViewMode="split"
      />
    );
    expect(screen.getByTestId('preview-empty-state')).toBeInTheDocument();

    rerender(
      <RichTextEditor
        label="Edge Case Test"
        value={null as unknown as string}
        defaultViewMode="split"
      />
    );
    expect(screen.getByTestId('preview-empty-state')).toBeInTheDocument();

    rerender(
      <RichTextEditor
        label="Edge Case Test"
        value="<p><strong>Malformed <em>nested</p><div>HTML chunk"
        defaultViewMode="split"
      />
    );
    const preview = screen.getByTestId('safe-preview-content');
    expect(preview).toHaveTextContent(/Malformed/i);
    expect(preview).toHaveTextContent(/HTML chunk/i);
  });

  it('switches cleanly between both sample datasets and simulated states in the Demo Shell', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Default dataset: Product Release Notes
    expect(
      screen.getByRole('heading', { name: 'Product Release Notes' })
    ).toBeInTheDocument();
    expect(screen.getByTestId('safe-preview-content')).toHaveTextContent(
      /Workspace Editor & Security Hardening/i
    );

    // Switch to Client Meeting Summary
    await user.click(screen.getByRole('button', { name: 'Client Meeting Summary' }));
    expect(
      screen.getByRole('heading', { name: 'Client Meeting Summary' })
    ).toBeInTheDocument();
    expect(screen.getByTestId('safe-preview-content')).toHaveTextContent(
      /Northstar Logistics — Q1 Portal Kickoff/i
    );

    // Simulate Loading
    await user.click(screen.getByRole('button', { name: 'Loading' }));
    expect(screen.getByTestId('editor-loading-skeleton')).toBeInTheDocument();

    // Simulate Empty
    await user.click(screen.getByRole('button', { name: 'Empty' }));
    expect(screen.getByTestId('preview-empty-state')).toBeInTheDocument();

    // Simulate Error and recover with Try Again
    await user.click(screen.getByRole('button', { name: 'Error' }));
    expect(screen.getByRole('alert')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Try Again' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    // Simulate Test XSS Safety
    await user.click(screen.getByRole('button', { name: 'Test XSS Safety' }));
    const preview = screen.getByTestId('safe-preview-content');
    expect(preview.querySelector('script')).toBeNull();
    expect(preview.querySelector('img')).toBeNull();
    expect(preview).toHaveTextContent(/Safe text still renders cleanly\./i);

    // Expand Developer Usage card
    const devToggle = screen.getByRole('button', {
      name: /Developer Usage & Integration Example/i,
    });
    expect(devToggle).toHaveAttribute('aria-expanded', 'false');
    await user.click(devToggle);
    expect(devToggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('button', { name: 'Copy Snippet' })).toBeInTheDocument();
  });
});
