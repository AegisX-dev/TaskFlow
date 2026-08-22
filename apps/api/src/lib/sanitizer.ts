/**
 * High-performance, zero-dependency HTML sanitizer preventing Stored XSS and script injections
 */
export function sanitizeHtmlText(input?: string | null): string | null {
  if (!input) return null;

  return input
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '')
    .replace(/<object\b[^<]*(?:(?!<\/object>)<[^<]*)*<\/object>/gi, '')
    .replace(/<embed\b[^<]*(?:(?!<\/embed>)<[^<]*)*<\/embed>/gi, '')
    .replace(/javascript:[^"']*/gi, '')
    .replace(/vbscript:[^"']*/gi, '')
    .replace(/data:text\/html[^"']*/gi, '')
    .replace(/on\w+\s*=\s*["'][^"']*["']/gi, '')
    .replace(/on\w+\s*=\s*[^"'\s>]+/gi, '')
    .trim();
}
