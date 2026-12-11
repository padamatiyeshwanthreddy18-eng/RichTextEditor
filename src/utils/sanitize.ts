import DOMPurify from 'dompurify';

export interface UrlValidationResult {
  valid: boolean;
  normalizedUrl?: string;
  reason?: string;
}

const ALLOWED_PROTOCOLS = new Set(['http:', 'https:', 'mailto:', 'tel:']);

const BLOCKED_SCHEME_PATTERN = /^\s*(javascript|data|vbscript|file|blob)\s*:/i;

const CONTROL_CHARS_PATTERN = /[\u0000-\u001F\u007F]/g;

const DOMAIN_LIKE_PATTERN =
  /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z]{2,})(?:[/?#].*)?$/;

/**
 * Validates and normalizes a user-provided link URL.
 * Strictly blocks javascript:, data:, vbscript:, file:, and blob: schemes,
 * including whitespace or control-character obfuscation attempts.
 */
export function validateSafeUrl(rawInput: unknown): UrlValidationResult {
  if (typeof rawInput !== 'string') {
    return { valid: false, reason: 'Please enter a URL.' };
  }

  const cleaned = rawInput.replace(CONTROL_CHARS_PATTERN, '').trim();
  if (!cleaned) {
    return { valid: false, reason: 'Please enter a URL.' };
  }

  // Reject dangerous schemes immediately (including embedded spaces before colon)
  const compactForSchemeCheck = cleaned.replace(/\s+/g, '');
  if (BLOCKED_SCHEME_PATTERN.test(compactForSchemeCheck)) {
    return {
      valid: false,
      reason: 'Unsafe link protocol blocked. Use https://, http://, mailto:, or tel:.',
    };
  }

  // Allow safe relative paths (/docs) and hash anchors (#section), but block protocol-relative (//)
  if ((cleaned.startsWith('/') && !cleaned.startsWith('//')) || cleaned.startsWith('#')) {
    return { valid: true, normalizedUrl: cleaned };
  }

  if (cleaned.startsWith('//')) {
    return {
      valid: false,
      reason: 'Please include an explicit protocol such as https://.',
    };
  }

  // If input already contains a scheme, parse and check allowlist
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(cleaned)) {
    try {
      const parsed = new URL(cleaned);
      if (!ALLOWED_PROTOCOLS.has(parsed.protocol)) {
        return {
          valid: false,
          reason: `Protocol "${parsed.protocol}" is not allowed. Use https://, http://, mailto:, or tel:.`,
        };
      }
      return { valid: true, normalizedUrl: parsed.href };
    } catch {
      return { valid: false, reason: 'Enter a valid URL (for example, https://example.com).' };
    }
  }

  // Support bare domains like "example.com/docs" by normalizing to https://
  if (DOMAIN_LIKE_PATTERN.test(cleaned)) {
    try {
      const parsed = new URL(`https://${cleaned}`);
      return { valid: true, normalizedUrl: parsed.href };
    } catch {
      return { valid: false, reason: 'Enter a valid URL (for example, https://example.com).' };
    }
  }

  return {
    valid: false,
    reason: 'Enter a valid URL starting with https://, http://, mailto:, or tel:.',
  };
}

/**
 * Boolean helper for Tiptap's Link validation hooks.
 */
export function isSafeUrl(url: string): boolean {
  return validateSafeUrl(url).valid;
}

/**
 * Safely coerces unknown / null / undefined values into a clean HTML string.
 */
export function normalizeHtmlInput(input: unknown): string {
  if (typeof input !== 'string') {
    return '';
  }
  return input;
}

const SANITIZE_CONFIG = {
  ALLOWED_TAGS: [
    'p',
    'br',
    'strong',
    'b',
    'em',
    'i',
    'u',
    's',
    'h1',
    'h2',
    'h3',
    'ul',
    'ol',
    'li',
    'blockquote',
    'code',
    'pre',
    'a',
    'hr',
    'span',
  ],
  ALLOWED_ATTR: ['href', 'target', 'rel', 'title'],
  FORBID_TAGS: [
    'script',
    'iframe',
    'object',
    'embed',
    'style',
    'form',
    'input',
    'textarea',
    'button',
    'svg',
    'math',
    'img',
  ],
  FORBID_ATTR: [
    'onerror',
    'onload',
    'onclick',
    'onmouseover',
    'onfocus',
    'onblur',
    'style',
  ],
  ALLOW_DATA_ATTR: false,
  ALLOWED_URI_REGEXP: /^(?:(?:https?|mailto|tel):|\/(?!\/)|#)/i,
};

type PurifierLike = {
  sanitize: (dirty: string, config?: Record<string, unknown>) => string;
  addHook?: (
    entryPoint: 'afterSanitizeAttributes',
    hook: (node: Element) => void
  ) => void;
};

let hookInstalled = false;

function ensureLinkSafetyHook(purifier: PurifierLike): void {
  if (hookInstalled || typeof purifier.addHook !== 'function') {
    return;
  }
  purifier.addHook('afterSanitizeAttributes', (node: Element) => {
    if (node.tagName === 'A') {
      const href = node.getAttribute('href');
      if (!href || !isSafeUrl(href)) {
        node.removeAttribute('href');
        node.removeAttribute('target');
        node.removeAttribute('rel');
      } else if (/^https?:/i.test(href)) {
        node.setAttribute('target', '_blank');
        node.setAttribute('rel', 'noopener noreferrer');
      } else {
        node.removeAttribute('target');
      }
    }
  });
  hookInstalled = true;
}

/**
 * Sanitizes untrusted HTML using DOMPurify so it is safe to render in the
 * Safe Preview pane. Strips <script>, <iframe>, event handlers (onerror/onload),
 * and unsafe URI schemes (javascript:/data:).
 */
export function sanitizeHtml(
  dirtyHtml: unknown,
  purifierOverride?: PurifierLike
): string {
  const raw = normalizeHtmlInput(dirtyHtml);
  if (!raw.trim()) {
    return '';
  }

  const purifier = purifierOverride ?? (DOMPurify as unknown as PurifierLike);
  if (!purifier || typeof purifier.sanitize !== 'function') {
    return '';
  }

  if (!purifierOverride) {
    ensureLinkSafetyHook(purifier);
  }

  return purifier.sanitize(raw, SANITIZE_CONFIG);
}

/**
 * Extracts normalized plain text from HTML for character counts and callbacks.
 */
export function extractPlainText(html: unknown): string {
  const raw = normalizeHtmlInput(html);
  if (!raw.trim()) {
    return '';
  }

  if (typeof document !== 'undefined') {
    const safe = sanitizeHtml(raw);
    const container = document.createElement('div');
    container.innerHTML = safe;
    return (container.textContent ?? '').replace(/\u00A0/g, ' ').trim();
  }

  return raw
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Determines whether an HTML document has no meaningful visible content.
 */
export function isContentEmpty(html: unknown): boolean {
  const raw = normalizeHtmlInput(html);
  if (!raw.trim()) {
    return true;
  }
  const plain = extractPlainText(raw);
  return plain.length === 0;
}

/**
 * Counts words in plain text cleanly.
 */
export function countWords(plainText: string): number {
  const trimmed = plainText.trim();
  if (!trimmed) {
    return 0;
  }
  return trimmed.split(/\s+/).length;
}
