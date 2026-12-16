import { memo } from "react";
import { Link } from "react-router-dom";
import { CheckIcon, MessageCircleIcon, PhoneIcon, Trash2Icon, XIcon } from "lucide-react";
import { LABELS } from "../../constants/labels";
import { formatDateTime, formatPrice, hasPrice } from "../../lib/format";
import ProductImage from "../ui/ProductImage";
import OrderStatusBadge from "../orders/OrderStatusBadge";

function AdminOrderRow({ order, busy, onAccept, onReject, onDelete }) {
  return (
    <article className="rounded-2xl border border-base-300 bg-base-100 p-3 sm:p-4 hover:shadow-md transition-shadow">
      <div className="flex gap-3 sm:gap-4">
        <div className="relative size-16 sm:size-20 shrink-0 rounded-xl overflow-hidden bg-base-200 border border-base-300">
          <ProductImage src={order.is_custom ? null : order.product_image} alt={order.product_name} width={160} sizes="80px" className="p-1" />
        </div>

        <div className="flex-1 min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-bold text-sm sm:text-base leading-tight line-clamp-2">{order.product_name}</p>
            {order.is_custom && <span className="badge badge-outline badge-xs">{LABELS.customOrder}</span>}
            <OrderStatusBadge status={order.status} />
          </div>
          <p className="text-xs sm:text-sm text-base-content/80">
            {order.customer_name} ·{" "}
            <a href={`tel:${order.customer_phone}`} className="inline-flex items-center gap-1 hover:text-primary">
              <PhoneIcon className="size-3" />
              {order.customer_phone}
            </a>
          </p>
          <p className="text-xs text-base-content/60">
            #{order.id} · {formatDateTime(order.created_at)} · {LABELS.quantity}: {order.quantity}
            {hasPrice(order.total_amount) && <> · <span className="font-semibold">{formatPrice(order.total_amount)}</span></>}
          </p>
          {order.status === "Rejected" && order.rejection_reason && (
            <p className="text-xs text-error line-clamp-2">{LABELS.reasonLabel}: {order.rejection_reason}</p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2 mt-3">
        <Link to={`/messages?customer=${order.customer_id}&order=${order.id}`} className="btn btn-sm btn-ghost gap-1">
          <MessageCircleIcon className="size-4" />
          {LABELS.chat}
        </Link>
        <button
          type="button"
          className="btn btn-sm btn-ghost text-error"
          onClick={() => onDelete(order)}
          disabled={busy}
          aria-label={`${LABELS.delete} #${order.id}`}
        >
          <Trash2Icon className="size-4" />
        </button>
        {order.status === "Placed" && (
          <>
            <button type="button" className="btn btn-sm btn-error btn-outline gap-1" disabled={busy} onClick={() => onReject(order)}>
              <XIcon className="size-4" />
              {LABELS.reject}
            </button>
            <button type="button" className="btn btn-sm btn-success gap-1" disabled={busy} onClick={() => onAccept(order)}>
              <CheckIcon className="size-4" />
              {LABELS.accept}
            </button>
          </>
        )}
      </div>
    </article>
  );
}

export default memo(AdminOrderRow);
