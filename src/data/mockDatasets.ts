export interface SampleDocument {
  id: 'release-notes' | 'meeting-summary';
  title: string;
  subtitle: string;
  updatedAt: string;
  content: string;
}

export const XSS_TEST_PAYLOAD =
  `<script>alert('xss')</script><img src=x onerror=alert(1)><p><strong>Safe text</strong> still renders cleanly.</p>`;

export const SAMPLE_DOCUMENTS: SampleDocument[] = [
  {
    id: 'release-notes',
    title: 'Product Release Notes',
    subtitle: 'Version 2.4 changelog & rollout guide',
    updatedAt: 'Updated Dec 11, 2026',
    content: `<h1>Release 2.4 — Workspace Editor & Security Hardening</h1>
<p>This release introduces our rebuilt rich text composer with live <strong>XSS-safe HTML previews</strong>, tighter link protocol validation, and cleaner keyboard navigation across desktop and mobile viewports.</p>
<h2>What’s New</h2>
<ul>
  <li><strong>Instant Split Preview:</strong> Write in Tiptap on the left while verifying sanitized HTML output side-by-side.</li>
  <li><strong>Strict Link Guardrails:</strong> Inline link popover validates URLs and blocks unsafe schemes such as <code>javascript:</code> and <code>data:</code>.</li>
  <li><strong>Accessible Toolbar Controls:</strong> Full <code>aria-pressed</code> state tracking, keyboard shortcuts, and screen-reader labels.</li>
</ul>
<h3>Rollout Checklist</h3>
<ol>
  <li>Audit outgoing HTML payloads through <code>DOMPurify.sanitize()</code> before rendering in shared workspaces.</li>
  <li>Enable <code>maxLength</code> limits on comment threads and release summaries.</li>
  <li>Verify responsive stacking on viewports under <code>768px</code>.</li>
</ol>
<blockquote>
  <p>Good writing tools disappear when you are thinking, and protect your users silently when content is shared.</p>
</blockquote>
<p>Read the full architecture guide at <a href="https://tiptap.dev/docs">tiptap.dev/docs</a> before migrating legacy editors.</p>`,
  },
  {
    id: 'meeting-summary',
    title: 'Client Meeting Summary',
    subtitle: 'Northstar Logistics — Q1 Portal Kickoff',
    updatedAt: 'Updated Dec 10, 2026',
    content: `<h1>Northstar Logistics — Q1 Portal Kickoff</h1>
<p><strong>Date:</strong> December 10, 2026 · <strong>Facilitator:</strong> Maya Lin · <strong>Attendees:</strong> Product, Frontend Engineering, Client Operations</p>
<h2>Key Decisions</h2>
<ul>
  <li>Standardize all client-facing note fields on the reusable <code>RichTextEditor</code> component to prevent raw HTML injection.</li>
  <li>Default operations staff to <em>Split View</em> so formatted dispatch notices can be verified prior to publishing.</li>
  <li>Cap shift handover notes at <code>2,500</code> characters to keep daily digests scannable.</li>
</ul>
<h2>Action Items</h2>
<ol>
  <li>Share the component props specification and integration snippet with the portal team by Friday.</li>
  <li>Run security verification against malformed HTML and embedded script payloads in staging.</li>
  <li>Confirm mobile review workflow with regional warehouse leads next Tuesday.</li>
</ol>
<blockquote>
  <p>Our coordinators copy snippets from spreadsheets and emails all day—having a clean paste experience and safe preview removes a major source of formatting errors.</p>
</blockquote>
<p>Send follow-up questions to <a href="mailto:portal-team@northstar.example">portal-team@northstar.example</a> or review the specification at <a href="https://owasp.org/www-community/xss-filter-evasion-cheatsheet">OWASP XSS Reference</a>.</p>`,
  },
];
