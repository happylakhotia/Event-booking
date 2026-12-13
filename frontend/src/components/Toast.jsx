import { useApp } from '../context/AppContext';

export default function Toast() {
  const { toast, dismissToast } = useApp();
  if (!toast) return null;

  const isError = toast.tone === 'error';
  const isInfo = toast.tone === 'info';

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-50 max-w-sm"
    >
      <div
        className={`flex items-center gap-3 px-4 py-3 rounded-lg bg-dark-surface/95 backdrop-blur-xl border shadow-2xl ${
          isError
            ? 'border-danger/50'
            : isInfo
              ? 'border-white/15'
              : 'border-success/50'
        }`}
      >
        <span
          className={`material-symbols-outlined text-lg shrink-0 ${
            isError ? 'text-danger' : isInfo ? 'text-coral' : 'text-success'
          }`}
          aria-hidden="true"
        >
          {isError ? 'error' : isInfo ? 'info' : 'check_circle'}
        </span>
        <span className="text-body-md text-text-primary">{toast.message}</span>
        <button
          type="button"
          onClick={dismissToast}
          aria-label="Dismiss notification"
          className="ml-1 text-text-muted hover:text-text-primary"
        >
          <span className="material-symbols-outlined text-base" aria-hidden="true">
            close
          </span>
        </button>
      </div>
    </div>
  );
}

