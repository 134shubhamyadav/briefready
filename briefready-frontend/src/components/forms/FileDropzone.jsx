import { useRef, useState } from 'react';
import { FileText, Upload, X } from 'lucide-react';
import { APP_CONFIG } from '../../constants/config';
import { validateUploadFile } from '../../utils/validators';

export function FileDropzone({ acceptExt = '.pdf,.docx', selectedFile, onFileSelect, onClear, error, setError }) {
  const inputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleCandidate = (file) => {
    const result = validateUploadFile(file);
    if (!result.isValid) {
      setError?.(result.error);
      return;
    }
    setError?.(null);
    onFileSelect(file, result.fileType);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleCandidate(file);
  };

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
        className={`relative flex flex-col items-center justify-center text-center px-6 py-10 rounded-xl border-2 border-dashed cursor-pointer transition-colors ${
          isDragging
            ? 'border-brand-600 bg-brand-50/60'
            : error
            ? 'border-rose-300 bg-rose-50/40'
            : 'border-ink-200 bg-ink-50/60 hover:border-brand-300 hover:bg-white'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={acceptExt}
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleCandidate(file);
            e.target.value = '';
          }}
        />
        <div className="w-11 h-11 rounded-xl bg-white border border-ink-200 shadow-sm flex items-center justify-center mb-3 text-ink-600">
          <Upload className="w-5 h-5" aria-hidden="true" />
        </div>
        <p className="text-sm font-medium text-ink-900">
          Drop your PDF or DOCX here, or <span className="text-brand-700 underline underline-offset-2">browse files</span>
        </p>
        <p className="mt-1 text-xs text-ink-500">
          Accepts {APP_CONFIG.acceptedExtensions.join(', ')} up to {APP_CONFIG.maxUploadMb} MB
        </p>
        {APP_CONFIG.useMockApi && (
          <p className="mt-2.5 text-[11px] font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-full px-2.5 py-0.5">
            Demo Mode: Loads a realistic extracted preview (PyMuPDF / python-docx run on backend)
          </p>
        )}
      </div>

      {selectedFile && (
        <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg bg-white border border-ink-200">
          <div className="flex items-center gap-2.5 min-w-0">
            <FileText className="w-4 h-4 text-brand-700 shrink-0" />
            <div className="min-w-0">
              <p className="text-sm font-medium text-ink-900 truncate">{selectedFile.name}</p>
              <p className="text-xs text-ink-500">
                {(selectedFile.size / 1024).toFixed(1)} KB
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onClear?.();
            }}
            className="p-1.5 rounded-md text-ink-400 hover:text-ink-700 hover:bg-ink-100"
            aria-label="Remove uploaded file"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {error && <p className="text-xs font-medium text-rose-700">{error}</p>}
    </div>
  );
}
