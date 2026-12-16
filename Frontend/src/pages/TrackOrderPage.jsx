import { LayoutDashboardIcon, ShoppingBagIcon } from "lucide-react";
import AdminDashboard from "../components/admin/AdminDashboard";
import AuthForms from "../components/auth/AuthForms";
import CustomerOrdersView from "../components/orders/CustomerOrdersView";
import { LABELS } from "../constants/labels";
import { useAuthStore } from "../store/useAuthStore";
import { useUiStore } from "../store/useUiStore";

// /track-order: customers see and manage their orders, admins get the
// dashboard, guests are asked to sign in.
function TrackOrderPage() {
  const user = useAuthStore((s) => s.user);
  const authMode = useUiStore((s) => s.authModal.mode);
  const setAuthMode = useUiStore((s) => s.setAuthMode);
  const isAdmin = user?.role === "admin";

  return (
    <div className="max-w-7xl w-full mx-auto px-3 sm:px-4 py-6 sm:py-10 space-y-6 flex-1">
      <header>
        <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-3">
          {isAdmin ? (
            <LayoutDashboardIcon className="size-7 sm:size-8 text-primary shrink-0" />
          ) : (
            <ShoppingBagIcon className="size-7 sm:size-8 text-primary shrink-0" />
          )}
          {isAdmin ? LABELS.dashboardTitle : user ? LABELS.navMyOrders : LABELS.ordersPageTitle}
        </h1>
        {!user && <p className="text-base-content/70 mt-2 text-sm sm:text-base">{LABELS.ordersPageSubtitle}</p>}
      </header>

      {!user && (
        <div className="card bg-base-100 shadow-lg border-2 border-primary/20 max-w-md mx-auto">
          <div className="card-body p-5 sm:p-6">
            <AuthForms mode={authMode} onModeChange={setAuthMode} />
          </div>
        </div>
      )}

      {isAdmin && <AdminDashboard />}
      {user?.role === "customer" && <CustomerOrdersView />}
    </div>
  );
}

export default TrackOrderPage;
