const EMAIL_RE = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
const PHONE_RE = /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}|\d{5}[\s.-]\d{5})\b/g;
const URL_RE = /\bhttps?:\/\/[^\s)>"']+/gi;

/**
 * Redacts common PII (emails, phone numbers, URLs) locally before sending text to an external AI engine.
 */
export function redactPiiText(text = '') {
  if (!text) return { redactedText: '', counts: { emails: 0, phones: 0, urls: 0, total: 0 } };
  let emails = 0;
  let phones = 0;
  let urls = 0;

  const redactedText = text
    .replace(EMAIL_RE, () => {
      emails += 1;
      return '[REDACTED_EMAIL]';
    })
    .replace(URL_RE, () => {
      urls += 1;
      return '[REDACTED_URL]';
    })
    .replace(PHONE_RE, () => {
      phones += 1;
      return '[REDACTED_PHONE]';
    });

  return {
    redactedText,
    counts: { emails, phones, urls, total: emails + phones + urls },
  };
}
