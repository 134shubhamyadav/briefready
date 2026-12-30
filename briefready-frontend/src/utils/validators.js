import { APP_CONFIG } from '../constants/config';

export function validateRequestText(text) {
  const trimmed = (text || '').trim();
  const wordCount = trimmed ? trimmed.split(/\s+/).length : 0;
  const charCount = trimmed.length;

  const warnings = [];
  let error = null;

  if (!trimmed) {
    error = 'Please paste a project request or upload a document or screenshot to continue.';
  } else if (charCount < 10) {
    error = 'Please enter at least a short sentence (10+ characters) so BriefReady can review it.';
  } else if (charCount > 30000) {
    error = `Request text is ${charCount.toLocaleString()} characters, which exceeds the 30,000-character limit. Please trim extra sections before analyzing.`;
  } else if (wordCount < 10) {
    warnings.push(
      'Very short request detected. BriefReady will still extract what is stated and flag missing decisions.'
    );
  } else if (charCount >= 26000) {
    warnings.push(
      `Approaching the 30,000-character limit (${(30000 - charCount).toLocaleString()} characters remaining).`
    );
  }

  return {
    isValid: !error,
    error,
    warnings,
    wordCount,
    charCount,
    trimmed,
  };
}

export function validateUploadFile(file) {
  if (!file) {
    return { isValid: false, error: 'No file selected.' };
  }

  const lowerName = file.name.toLowerCase();
  const normalizedMime = (file.type || '').split(';')[0].trim().toLowerCase();
  const hasValidExt = APP_CONFIG.acceptedExtensions.some((ext) => lowerName.endsWith(ext));
  const hasValidMime = !normalizedMime || APP_CONFIG.acceptedMimeTypes.includes(normalizedMime);

  if (!hasValidExt || !hasValidMime) {
    return {
      isValid: false,
      error: `Unsupported file type. Please upload a ${APP_CONFIG.acceptedExtensions.join(' or ')} file.`,
    };
  }

  const maxBytes = APP_CONFIG.maxUploadMb * 1024 * 1024;
  if (file.size > maxBytes) {
    return {
      isValid: false,
      error: `File exceeds the ${APP_CONFIG.maxUploadMb} MB limit. Please upload a smaller document.`,
    };
  }

  let fileType = 'text';
  if (lowerName.endsWith('.pdf')) fileType = 'pdf';
  else if (lowerName.endsWith('.docx')) fileType = 'docx';
  else if (APP_CONFIG.acceptedImageExtensions.some((ext) => lowerName.endsWith(ext))) fileType = 'image';

  return {
    isValid: true,
    error: null,
    fileType,
  };
}
