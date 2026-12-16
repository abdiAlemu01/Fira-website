import { AlertCircleIcon, RefreshCwIcon } from "lucide-react";
import { LABELS } from "../../constants/labels";

// Consistent loading / error / empty states used across the app.

export function LoadingState({ label = LABELS.loading, className = "" }) {
  return (
    <div className={`flex flex-col items-center justify-center gap-3 py-10 text-base-content/70 ${className}`} role="status">
      <span className="loading loading-spinner loading-md text-primary" aria-hidden="true" />
      <span className="text-sm">{label}</span>
    </div>
  );
}

export function ErrorState({ title = LABELS.genericError, message, onRetry, retrying = false, className = "" }) {
  return (
    <div role="alert" className={`alert alert-error flex-col sm:flex-row items-start sm:items-center gap-3 ${className}`}>
      <AlertCircleIcon className="size-6 shrink-0" aria-hidden="true" />
      <div className="flex-1 text-left">
        <p className="font-semibold">{title}</p>
        {message && message !== title && <p className="text-sm opacity-90">{message}</p>}
      </div>
      {onRetry && (
        <button type="button" className="btn btn-sm btn-outline gap-2" onClick={onRetry} disabled={retrying}>
          <RefreshCwIcon className={`size-4 ${retrying ? "animate-spin" : ""}`} />
          {LABELS.retry}
        </button>
      )}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action, className = "" }) {
  return (
    <div className={`flex flex-col items-center justify-center text-center gap-3 py-12 px-4 ${className}`}>
      {Icon && (
        <div className="bg-base-200 rounded-full p-5">
          <Icon className="size-10 text-base-content/40" aria-hidden="true" />
        </div>
      )}
      {title && <h3 className="text-lg font-semibold">{title}</h3>}
      {description && <p className="text-sm text-base-content/70 max-w-sm">{description}</p>}
      {action}
    </div>
  );
}
