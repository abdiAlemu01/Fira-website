import { Link } from "react-router-dom";
import { ClockIcon, MessageCircleIcon, ShoppingBagIcon, UsersIcon } from "lucide-react";
import { LABELS } from "../../constants/labels";
import { useCustomers } from "../../hooks/useAdminData";
import { useUnreadMessageCount } from "../../hooks/useChat";
import { useOrders } from "../../hooks/useOrders";
import AdminOrdersPanel from "./AdminOrdersPanel";
import ContactMessagesPanel from "./ContactMessagesPanel";
import CustomersPanel from "./CustomersPanel";

function StatCard({ icon, label, value, tone, to }) {
  const Icon = icon;
  const content = (
    <div className="stat bg-base-100 rounded-2xl shadow border border-base-300/60 py-3 px-4">
      <div className={`stat-figure ${tone}`}>
        <Icon className="size-7" />
      </div>
      <div className="stat-title text-xs sm:text-sm whitespace-normal">{label}</div>
      <div className="stat-value text-2xl sm:text-3xl">{value ?? "–"}</div>
    </div>
  );
  return to ? <Link to={to} className="hover:opacity-90">{content}</Link> : content;
}

function AdminDashboard() {
  const ordersQuery = useOrders({ refetchInterval: 30_000 });
  const customersQuery = useCustomers();
  const unreadMessages = useUnreadMessageCount();
  const orders = ordersQuery.data;
  const pending = orders?.filter((o) => o.status === "Placed").length;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard icon={ClockIcon} label={LABELS.statPendingOrders} value={pending} tone="text-warning" />
        <StatCard icon={ShoppingBagIcon} label={LABELS.statTotalOrders} value={orders?.length} tone="text-primary" />
        <StatCard icon={UsersIcon} label={LABELS.statCustomers} value={customersQuery.data?.length} tone="text-secondary" />
        <StatCard icon={MessageCircleIcon} label={LABELS.statUnreadMessages} value={unreadMessages} tone="text-accent" to="/messages" />
      </div>

      <AdminOrdersPanel ordersQuery={ordersQuery} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <CustomersPanel customersQuery={customersQuery} />
        <ContactMessagesPanel />
      </div>
    </div>
  );
}

export default AdminDashboard;
