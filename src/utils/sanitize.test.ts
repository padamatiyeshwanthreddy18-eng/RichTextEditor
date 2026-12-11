import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import createDOMPurify from 'dompurify';
import {
  countWords,
  extractPlainText,
  isContentEmpty,
  isSafeUrl,
  normalizeHtmlInput,
  sanitizeHtml,
  validateSafeUrl,
} from './sanitize';

const dom = new JSDOM('');
const purifier = createDOMPurify(dom.window as unknown as Window & typeof globalThis);

test('validateSafeUrl accepts safe protocols, relative paths, and bare domains', () => {
  assert.deepEqual(validateSafeUrl('https://tiptap.dev/docs'), {
    valid: true,
    normalizedUrl: 'https://tiptap.dev/docs',
  });
  assert.deepEqual(validateSafeUrl('http://example.com'), {
    valid: true,
    normalizedUrl: 'http://example.com/',
  });
  assert.deepEqual(validateSafeUrl('mailto:team@example.com'), {
    valid: true,
    normalizedUrl: 'mailto:team@example.com',
  });
  assert.deepEqual(validateSafeUrl('tel:+15551234567'), {
    valid: true,
    normalizedUrl: 'tel:+15551234567',
  });
  assert.deepEqual(validateSafeUrl('linear.app/docs'), {
    valid: true,
    normalizedUrl: 'https://linear.app/docs',
  });
  assert.deepEqual(validateSafeUrl('/guides/editor'), {
    valid: true,
    normalizedUrl: '/guides/editor',
  });
  assert.deepEqual(validateSafeUrl('#overview'), {
    valid: true,
    normalizedUrl: '#overview',
  });
});

test('validateSafeUrl blocks javascript:, data:, vbscript:, file:, and obfuscated schemes', () => {
  const dangerous = [
    'javascript:alert(1)',
    'JAVASCRIPT:alert("xss")',
    '  java\tscript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'vbscript:msgbox(1)',
    'file:///etc/passwd',
    '//evil.example.com/phish',
    '',
    '   ',
  ];

  for (const url of dangerous) {
    const result = validateSafeUrl(url);
    assert.equal(result.valid, false, `Expected "${url}" to be blocked`);
    assert.equal(isSafeUrl(url), false);
  }
});

test('sanitizeHtml strips scripts, iframes, event handlers, and unsafe hrefs while keeping safe formatting', () => {
  const dirty =
    `<script>alert('xss')</script>` +
    `<img src="x" onerror="alert(1)" />` +
    `<iframe src="https://evil.example"></iframe>` +
    `<a href="javascript:alert(1)">Bad JS Link</a>` +
    `<a href="data:text/html,<script>alert(1)</script>">Bad Data Link</a>` +
    `<p onclick="alert(2)"><strong>Safe text</strong> and <a href="https://example.com">Valid Link</a></p>`;

  const clean = sanitizeHtml(dirty, purifier);

  assert.equal(clean.includes('<script'), false);
  assert.equal(clean.includes('<iframe'), false);
  assert.equal(clean.includes('<img'), false);
  assert.equal(clean.includes('onerror'), false);
  assert.equal(clean.includes('onclick'), false);
  assert.equal(clean.includes('javascript:'), false);
  assert.equal(clean.includes('data:text/html'), false);
  assert.equal(clean.includes('<strong>Safe text</strong>'), true);
  assert.equal(clean.includes('https://example.com'), true);
});

test('normalizeHtmlInput, isContentEmpty, extractPlainText, and countWords handle edge cases safely', () => {
  assert.equal(normalizeHtmlInput(null), '');
  assert.equal(normalizeHtmlInput(undefined), '');
  assert.equal(normalizeHtmlInput(42), '');
  assert.equal(normalizeHtmlInput('<p>Hi</p>'), '<p>Hi</p>');

  assert.equal(isContentEmpty(''), true);
  assert.equal(isContentEmpty('<p></p>'), true);
  assert.equal(isContentEmpty('<p><br></p>'), true);
  assert.equal(isContentEmpty(null), true);
  assert.equal(isContentEmpty('<p>Hello world</p>'), false);

  assert.equal(extractPlainText('<h1>Title</h1><p>Hello <strong>world</strong></p>'), 'Title Hello world');
  assert.equal(countWords(''), 0);
  assert.equal(countWords('   one   two  three '), 3);
});
