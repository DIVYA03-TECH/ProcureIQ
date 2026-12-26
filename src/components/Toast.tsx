import { useEffect, useId } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, AlertTriangle, Info, X } from 'lucide-react';
import {
  AnimatedTickIcon,
  modalBackdropVariants,
  modalPanelVariants,
  motionTokens,
} from '../motion.tsx';

export interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

export function ToastStack({
  toasts,
  onDismiss,
}: {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}) {
  return (
    <div
      className="fixed top-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2.5rem)] pointer-events-none"
      aria-live="polite"
      aria-atomic="false"
    >
      <AnimatePresence>
        {toasts.map((t) => {
          const isError = t.type === 'error';
          const isSuccess = t.type === 'success';
          const borderAccent = isError
            ? 'border-status-red-border'
            : isSuccess
            ? 'border-status-green-border'
            : 'border-border-strong';
          const iconBg = isError
            ? 'bg-status-red-bg text-status-red-text'
            : isSuccess
            ? 'bg-status-green-bg text-status-green-text'
            : 'bg-primary-soft text-primary';

          return (
            <motion.div
              key={t.id}
              role={isError ? 'alert' : 'status'}
              initial={{ opacity: 0, x: 32, scale: 0.98 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, transition: { duration: motionTokens.duration.fast } }}
              transition={{ duration: motionTokens.duration.toast, ease: motionTokens.ease.out }}
              className={`pointer-events-auto flex items-start gap-3 bg-surface border ${borderAccent} rounded-xl px-4 py-3 shadow-card-hover text-sm text-heading ${
                isError ? 'animate-shake-once' : ''
              }`}
            >
              <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${iconBg}`}>
                {isSuccess && <AnimatedTickIcon className="w-4 h-4" />}
                {isError && <AlertCircle className="w-4 h-4" aria-hidden="true" />}
                {!isSuccess && !isError && <Info className="w-4 h-4" aria-hidden="true" />}
              </div>
              <span className="flex-1 leading-snug pt-0.5">{t.message}</span>
              <button
                type="button"
                onClick={() => onDismiss(t.id)}
                className="p-1 text-muted hover:text-heading rounded-md hover:bg-primary-soft shrink-0"
                aria-label="Dismiss notification"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  const titleId = useId();
  const messageId = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onCancel]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          variants={modalBackdropVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          className="fixed inset-0 z-50 flex items-center justify-center bg-sidebar/45 backdrop-blur-[1px] p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) onCancel();
          }}
        >
          <motion.div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={messageId}
            variants={modalPanelVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="bg-surface border border-border-subtle rounded-xl w-full max-w-md p-6 shadow-xl"
          >
            <div className="flex items-start gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  destructive
                    ? 'bg-status-red-bg text-status-red-text'
                    : 'bg-status-amber-bg text-status-amber-text'
                }`}
              >
                <AlertTriangle className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h3 id={titleId} className="text-base font-bold text-heading">
                  {title}
                </h3>
                <p id={messageId} className="mt-1.5 text-sm text-body leading-relaxed">
                  {message}
                </p>
              </div>
            </div>
            <div className="mt-6 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={onCancel}
                className="px-4 py-2 text-sm font-medium text-heading bg-surface border border-border-strong rounded-lg hover:bg-primary-soft"
              >
                {cancelLabel}
              </button>
              <button
                type="button"
                onClick={onConfirm}
                className={`px-4 py-2 text-sm font-semibold text-white rounded-lg ${
                  destructive
                    ? 'bg-status-red-text hover:brightness-95'
                    : 'bg-primary hover:bg-primary-hover'
                }`}
              >
                {confirmLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
