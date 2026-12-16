import { useState } from "react";
import { LABELS } from "../../constants/labels";
import Modal from "../ui/Modal";

function RejectOrderModal({ order, onClose, onConfirm, submitting }) {
  const [reason, setReason] = useState("");

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!reason.trim() || submitting) return;
    onConfirm(reason.trim());
  };

  return (
    <Modal open={Boolean(order)} onClose={onClose} title={LABELS.rejectTitle} closeDisabled={submitting}>
      {order && (
        <form onSubmit={handleSubmit} className="space-y-4">
          <p className="text-sm text-base-content/70">{LABELS.rejectFor(order.product_name, order.customer_name)}</p>
          <textarea
            className="textarea textarea-bordered w-full"
            placeholder={LABELS.rejectPlaceholder}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            maxLength={1000}
            rows={3}
            required
            autoFocus
          />
          <div className="modal-action">
            <button type="button" className="btn btn-ghost" onClick={onClose} disabled={submitting}>
              {LABELS.cancel}
            </button>
            <button type="submit" className="btn btn-error" disabled={!reason.trim() || submitting}>
              {submitting && <span className="loading loading-spinner loading-sm" />}
              {LABELS.reject} {LABELS.confirm}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}

export default RejectOrderModal;
