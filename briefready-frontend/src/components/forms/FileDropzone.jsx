import { useRef, useState } from 'react';
import { FileText, Upload, X } from 'lucide-react';
import { APP_CONFIG } from '../../constants/config';
import { validateUploadFile } from '../../utils/validators';

export function FileDropzone({
  acceptExt = APP_CONFIG.acceptedExtensions.join(','),
  multiple = false,
  uploadedFiles = [],
  selectedFile = null,
  onFileSelect,
  onFilesSelect,
  onClear,
  onRemoveFile,
  error,
  setError,
  hintText,
}) {
  const inputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleCandidates = (fileList) => {
    const files = Array.from(fileList || []);
    if (!files.length) return;

    const validPairs = [];
    for (const file of files) {
      const result = validateUploadFile(file);
      if (!result.isValid) {
        setError?.(result.error);
        if (!multiple) return;
      } else {
        validPairs.push({ file, fileType: result.fileType });
      }
    }

    if (!validPairs.length) return;
    setError?.(null);

    if (onFilesSelect) {
      onFilesSelect(validPairs);
    } else if (onFileSelect) {
      onFileSelect(validPairs[0].file, validPairs[0].fileType);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    handleCandidates(e.dataTransfer.files);
  };

  const displayFiles = uploadedFiles.length > 0 ? uploadedFiles : selectedFile ? [selectedFile] : [];

  return (
    <div className="space-y-2.5">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        className={`relative flex flex-col items-center justify-center text-center px-6 py-9 rounded-xl border-2 border-dashed cursor-pointer transition-colors ${
          isDragging
            ? 'border-brand-700 bg-brand-50/60'
            : error
            ? 'border-missing-border bg-missing-bg/50'
            : 'border-ink-200 bg-ink-50/60 hover:border-brand-300 hover:bg-white'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple={multiple}
          accept={acceptExt}
          className="hidden"
          onChange={(e) => {
            handleCandidates(e.target.files);
            e.target.value = '';
          }}
        />
        <div className="w-11 h-11 rounded-xl bg-white border border-ink-200 flex items-center justify-center mb-3 text-ink-600">
          <Upload className="w-5 h-5" aria-hidden="true" />
        </div>
        <p className="text-sm font-medium text-ink-900">
          Drop {multiple ? 'one or more files' : 'your file'} here, or{' '}
          <span className="text-brand-700 underline underline-offset-2">browse files</span>
        </p>
        <p className="mt-1 text-xs text-ink-500">
          {hintText ||
            `Accepts .pdf, .docx, .txt, .md, .eml, .csv & screenshots up to ${APP_CONFIG.maxUploadMb} MB · Processed in memory`}
        </p>
      </div>

      {displayFiles.length > 0 && (
        <div className="space-y-1.5">
          {displayFiles.map((file, idx) => (
            <div
              key={`${file.name}-${idx}`}
              className="flex items-center justify-between gap-3 px-3.5 py-2 rounded-lg bg-white border border-ink-200"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <FileText className="w-4 h-4 text-brand-700 shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ink-900 truncate">{file.name}</p>
                  <p className="text-xs text-ink-500">{(file.size / 1024).toFixed(1)} KB</p>
                </div>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (onRemoveFile) onRemoveFile(idx);
                  else onClear?.();
                }}
                className="p-1.5 rounded-md text-ink-400 hover:text-ink-700 hover:bg-ink-100"
                aria-label={`Remove ${file.name}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {error && <p className="text-xs font-medium text-missing-text">{error}</p>}
    </div>
  );
}
