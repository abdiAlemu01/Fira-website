import { LABELS } from "../../constants/labels";
import { useUiStore } from "../../store/useUiStore";
import Modal from "../ui/Modal";
import AuthForms from "./AuthForms";

function AuthModal() {
  const authModal = useUiStore((s) => s.authModal);
  const setAuthMode = useUiStore((s) => s.setAuthMode);
  const closeAuthModal = useUiStore((s) => s.closeAuthModal);
  const resumeAfterSignIn = useUiStore((s) => s.resumeAfterSignIn);
  const hasPendingOrder = useUiStore((s) => Boolean(s.pendingOrderProduct));

  return (
    <Modal
      open={authModal.open}
      onClose={closeAuthModal}
      title={authModal.mode === "login" ? LABELS.signInTitle : LABELS.registerTitle}
      size="max-w-md"
    >
      {hasPendingOrder && <div className="alert alert-info text-sm py-2 mb-4">{LABELS.signInToOrderHint}</div>}
      {/* key resets form state each time the dialog opens */}
      <AuthForms
        key={String(authModal.open)}
        mode={authModal.mode}
        onModeChange={setAuthMode}
        onSuccess={resumeAfterSignIn}
      />
    </Modal>
  );
}

export default AuthModal;
