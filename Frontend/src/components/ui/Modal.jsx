import { useEffect, useRef } from "react";
import { XIcon } from "lucide-react";
import { LABELS } from "../../constants/labels";

// Controlled, accessible modal: Escape and backdrop click close it, focus moves
// into the dialog when it opens and page scroll is locked.
function Modal({ open, onClose, title, children, size = "max-w-lg", closeDisabled = false }) {
  const boxRef = useRef(null);
  // Latest handlers in a ref so inline callbacks from parents don't re-run the
  // effect (which would steal focus from inputs on every render).
  const latest = useRef({ onClose, closeDisabled });
  useEffect(() => {
    latest.current = { onClose, closeDisabled };
  });

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape" && !latest.current.closeDisabled) latest.current.onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    boxRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="modal modal-open modal-bottom sm:modal-middle bg-black/60" role="dialog" aria-modal="true" aria-label={title}>
      <div ref={boxRef} tabIndex={-1} className={`modal-box ${size} outline-none`}>
        <button
          type="button"
          className="btn btn-sm btn-circle btn-ghost absolute right-3 top-3"
          onClick={onClose}
          disabled={closeDisabled}
          aria-label={LABELS.close}
        >
          <XIcon className="size-4" />
        </button>
        {title && <h3 className="font-bold text-xl mb-4 pr-10">{title}</h3>}
        {children}
      </div>
      <button
        type="button"
        className="modal-backdrop"
        aria-label={LABELS.close}
        onClick={closeDisabled ? undefined : onClose}
      />
    </div>
  );
}

export default Modal;
