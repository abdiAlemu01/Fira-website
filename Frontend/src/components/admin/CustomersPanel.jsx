import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { MessageCircleIcon, PhoneIcon, SearchIcon, UsersIcon } from "lucide-react";
import { getErrorMessage } from "../../api/client";
import { LABELS } from "../../constants/labels";
import { formatDate } from "../../lib/format";
import { EmptyState, ErrorState, LoadingState } from "../ui/StateViews";

function CustomersPanel({ customersQuery }) {
  const [search, setSearch] = useState("");
  const customers = useMemo(() => customersQuery.data || [], [customersQuery.data]);

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return customers;
    return customers.filter((c) => c.full_name?.toLowerCase().includes(term) || c.phone_number?.includes(term));
  }, [customers, search]);

  return (
    <section className="card bg-base-100 shadow-lg border border-base-300/60">
      <div className="card-body p-4 sm:p-6">
        <div className="flex items-center justify-between gap-3 mb-2">
          <div className="flex items-center gap-3">
            <div className="size-11 rounded-2xl bg-primary/10 flex items-center justify-center">
              <UsersIcon className="size-6 text-primary" />
            </div>
            <h2 className="text-xl font-bold">{LABELS.customersTitle}</h2>
          </div>
          <span className="badge badge-primary">{customers.length}</span>
        </div>

        <label className="input input-bordered input-sm flex items-center gap-2">
          <SearchIcon className="size-4 opacity-60" />
          <input type="search" className="grow" placeholder={LABELS.searchCustomers} value={search} onChange={(e) => setSearch(e.target.value)} />
        </label>

        {customersQuery.isPending ? (
          <LoadingState />
        ) : customersQuery.isError ? (
          <ErrorState message={getErrorMessage(customersQuery.error)} onRetry={() => customersQuery.refetch()} />
        ) : visible.length === 0 ? (
          <EmptyState icon={UsersIcon} title={customers.length === 0 ? LABELS.customersEmpty : LABELS.noConversationMatch} />
        ) : (
          <ul className="space-y-2 max-h-96 overflow-y-auto pr-1 mt-2">
            {visible.map((customer) => (
              <li key={customer.id} className="rounded-xl border border-base-300 px-3 py-2 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold truncate">{customer.full_name}</p>
                  <a href={`tel:${customer.phone_number}`} className="text-sm text-base-content/70 inline-flex items-center gap-1 hover:text-primary">
                    <PhoneIcon className="size-3" /> {customer.phone_number}
                  </a>
                  <p className="text-xs text-base-content/50">
                    {LABELS.joinedOn}: {formatDate(customer.created_at)} · {LABELS.ordersCount(customer.total_orders ?? 0)}
                    {customer.pending_orders > 0 && (
                      <span className="badge badge-warning badge-xs ml-2">{customer.pending_orders}</span>
                    )}
                  </p>
                </div>
                <Link
                  to={`/messages?customer=${customer.id}`}
                  className="btn btn-sm btn-ghost btn-circle shrink-0"
                  aria-label={`${LABELS.messageCustomer}: ${customer.full_name}`}
                  title={LABELS.messageCustomer}
                >
                  <MessageCircleIcon className="size-4" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

export default CustomersPanel;
