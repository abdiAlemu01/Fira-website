import { useCallback } from "react";
import { Link } from "react-router-dom";
import { PackageIcon, PhoneIcon, UserIcon } from "lucide-react";
import { getErrorMessage } from "../../api/client";
import { LABELS } from "../../constants/labels";
import { useDeleteOrder, useOrders } from "../../hooks/useOrders";
import { useAuthStore } from "../../store/useAuthStore";
import { EmptyState, ErrorState, LoadingState } from "../ui/StateViews";
import CustomerOrderCard from "./CustomerOrderCard";
import CustomOrderForm from "./CustomOrderForm";

function CustomerOrdersView() {
  const user = useAuthStore((s) => s.user);
  const ordersQuery = useOrders();
  const cancelOrder = useDeleteOrder();
  const orders = ordersQuery.data || [];

  const { mutate: cancel } = cancelOrder;
  const handleCancel = useCallback(
    (order) => {
      if (window.confirm(LABELS.confirmCancelOrder)) cancel(order.id);
    },
    [cancel]
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] items-start">
      <section className="card bg-base-100 shadow-lg border border-base-300/60 order-2 lg:order-1">
        <div className="card-body p-4 sm:p-6">
          <div className="flex items-center justify-between gap-3 mb-2">
            <h2 className="card-title text-xl sm:text-2xl">{LABELS.myOrdersTitle}</h2>
            {orders.length > 0 && <span className="badge badge-primary">{orders.length}</span>}
          </div>

          {ordersQuery.isPending ? (
            <LoadingState />
          ) : ordersQuery.isError ? (
            <ErrorState message={getErrorMessage(ordersQuery.error)} onRetry={() => ordersQuery.refetch()} retrying={ordersQuery.isFetching} />
          ) : orders.length === 0 ? (
            <EmptyState
              icon={PackageIcon}
              title={LABELS.myOrdersEmpty}
              description={LABELS.myOrdersEmptyHint}
              action={<Link to="/" className="btn btn-primary btn-sm">{LABELS.browseProducts}</Link>}
            />
          ) : (
            <div className="space-y-3">
              {orders.map((order) => (
                <CustomerOrderCard
                  key={order.id}
                  order={order}
                  onCancel={handleCancel}
                  cancelling={cancelOrder.isPending && cancelOrder.variables === order.id}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      <aside className="space-y-6 order-1 lg:order-2">
        <div className="card bg-base-100 shadow-lg border border-base-300/60">
          <div className="card-body p-4 sm:p-6 gap-2">
            <h2 className="card-title text-lg gap-2">
              <UserIcon className="size-5 text-primary" />
              {LABELS.profileTitle}
            </h2>
            <p className="font-medium">{user.full_name}</p>
            <p className="text-sm text-base-content/70 flex items-center gap-2">
              <PhoneIcon className="size-4" /> {user.phone_number}
            </p>
          </div>
        </div>
        <CustomOrderForm />
      </aside>
    </div>
  );
}

export default CustomerOrdersView;
