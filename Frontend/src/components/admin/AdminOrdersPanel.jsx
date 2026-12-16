import { useCallback, useMemo, useState } from "react";
import { SearchIcon, ShieldCheckIcon, ShoppingBagIcon } from "lucide-react";
import { getErrorMessage } from "../../api/client";
import { LABELS, STATUS_LABELS } from "../../constants/labels";
import { useDeleteOrder, useUpdateOrderStatus } from "../../hooks/useOrders";
import { EmptyState, ErrorState, LoadingState } from "../ui/StateViews";
import AdminOrderRow from "./AdminOrderRow";
import RejectOrderModal from "./RejectOrderModal";

const FILTERS = ["Placed", "Accepted", "Rejected", "all"];

function AdminOrdersPanel({ ordersQuery }) {
  const [filter, setFilter] = useState("Placed");
  const [search, setSearch] = useState("");
  const [rejecting, setRejecting] = useState(null);
  const updateStatus = useUpdateOrderStatus();
  const deleteOrder = useDeleteOrder({ successMessage: LABELS.orderDeleted });
  const orders = useMemo(() => ordersQuery.data || [], [ordersQuery.data]);

  const counts = useMemo(() => {
    const result = { all: orders.length, Placed: 0, Accepted: 0, Rejected: 0 };
    orders.forEach((o) => { result[o.status] = (result[o.status] || 0) + 1; });
    return result;
  }, [orders]);

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    return orders.filter(
      (o) =>
        (filter === "all" || o.status === filter) &&
        (!term ||
          o.product_name?.toLowerCase().includes(term) ||
          o.customer_name?.toLowerCase().includes(term) ||
          o.customer_phone?.includes(term) ||
          String(o.id) === term.replace("#", ""))
    );
  }, [orders, filter, search]);

  const { mutate: changeStatus } = updateStatus;
  const { mutate: removeOrder } = deleteOrder;

  const handleAccept = useCallback((order) => changeStatus({ orderId: order.id, status: "Accepted" }), [changeStatus]);
  const handleDelete = useCallback(
    (order) => {
      if (window.confirm(LABELS.confirmDeleteOrder)) removeOrder(order.id);
    },
    [removeOrder]
  );
  const handleConfirmReject = (reason) =>
    changeStatus(
      { orderId: rejecting.id, status: "Rejected", rejectionReason: reason },
      { onSettled: () => setRejecting(null) }
    );

  const busyId = (updateStatus.isPending && updateStatus.variables?.orderId) || (deleteOrder.isPending && deleteOrder.variables);

  return (
    <section className="card bg-base-100 shadow-lg border border-base-300/60">
      <div className="card-body p-4 sm:p-6">
        <div className="flex items-center gap-3 mb-2">
          <div className="size-11 rounded-2xl bg-secondary/10 flex items-center justify-center">
            <ShieldCheckIcon className="size-6 text-secondary" />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-bold">{LABELS.adminOrdersTitle}</h2>
            <p className="text-base-content/60 text-sm">{LABELS.adminOrdersHint}</p>
          </div>
        </div>

        <div className="flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
          <div role="tablist" className="tabs tabs-boxed w-fit max-w-full overflow-x-auto">
            {FILTERS.map((key) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={filter === key}
                className={`tab gap-1 whitespace-nowrap ${filter === key ? "tab-active" : ""}`}
                onClick={() => setFilter(key)}
              >
                {key === "all" ? LABELS.filterAll : STATUS_LABELS[key]}
                {ordersQuery.data && <span className="badge badge-sm">{counts[key] || 0}</span>}
              </button>
            ))}
          </div>
          <label className="input input-bordered input-sm flex items-center gap-2 md:w-64">
            <SearchIcon className="size-4 opacity-60" />
            <input type="search" className="grow" placeholder={LABELS.searchCustomers} value={search} onChange={(e) => setSearch(e.target.value)} />
          </label>
        </div>

        <div className="mt-3">
          {ordersQuery.isPending ? (
            <LoadingState />
          ) : ordersQuery.isError ? (
            <ErrorState message={getErrorMessage(ordersQuery.error)} onRetry={() => ordersQuery.refetch()} retrying={ordersQuery.isFetching} />
          ) : visible.length === 0 ? (
            <EmptyState icon={ShoppingBagIcon} title={orders.length === 0 ? LABELS.adminOrdersEmpty : LABELS.adminOrdersFilteredEmpty} />
          ) : (
            <div className="space-y-3 max-h-[40rem] overflow-y-auto pr-1">
              {visible.map((order) => (
                <AdminOrderRow
                  key={order.id}
                  order={order}
                  busy={busyId === order.id}
                  onAccept={handleAccept}
                  onReject={setRejecting}
                  onDelete={handleDelete}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <RejectOrderModal
        key={rejecting?.id ?? "none"}
        order={rejecting}
        onClose={() => setRejecting(null)}
        onConfirm={handleConfirmReject}
        submitting={updateStatus.isPending}
      />
    </section>
  );
}

export default AdminOrdersPanel;
