import { Check, Copy } from 'lucide-react';
import { useClipboard } from '../../hooks/useClipboard';
import { useToast } from '../../context/ToastContext';
import { Button } from '../ui/Button';

export function CopyButton({
  text,
  label = 'Copy',
  copiedLabel = 'Copied',
  toastMessage = 'Copied to clipboard',
  variant = 'secondary',
  size = 'sm',
  className = '',
  id = 'copy',
}) {
  const { copy, isCopied } = useClipboard();
  const { showToast } = useToast();
  const copied = isCopied(id);

  const handleCopy = async (e) => {
    e.stopPropagation();
    const ok = await copy(text, id);
    if (ok) {
      if (toastMessage) showToast({ message: toastMessage, type: 'success' });
    } else {
      showToast({ message: 'Unable to copy automatically. Please select and copy manually.', type: 'error' });
    }
  };

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      onClick={handleCopy}
      icon={copied ? Check : Copy}
      className={copied ? 'text-confirmed-text border-confirmed-border bg-confirmed-bg hover:bg-confirmed-bg ' + className : className}
      aria-live="polite"
    >
      {copied ? copiedLabel : label}
    </Button>
  );
}
