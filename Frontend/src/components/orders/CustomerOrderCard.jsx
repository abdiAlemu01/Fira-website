import { memo } from "react";
import { Link } from "react-router-dom";
import { MessageCircleIcon, XCircleIcon } from "lucide-react";
import { LABELS } from "../../constants/labels";
import { formatDateTime, formatPrice, hasPrice } from "../../lib/format";
import ProductImage from "../ui/ProductImage";
import OrderProgress from "./OrderProgress";
import OrderStatusBadge from "./OrderStatusBadge";

function CustomerOrderCard({ order, onCancel, cancelling }) {
  const productLink = order.product_id ? `/product/${order.product_id}` : null;
  const image = (
    <div className="relative size-16 sm:size-20 shrink-0 rounded-xl overflow-hidden bg-base-200 border border-base-300">
      <ProductImage src={order.is_custom ? null : order.product_image} alt={order.product_name} width={160} sizes="80px" className="p-1" />
    </div>
  );

  return (
    <article className="rounded-2xl border border-base-300 bg-base-100 p-3 sm:p-4 space-y-3">
      <div className="flex gap-3">
        {productLink ? <Link to={productLink}>{image}</Link> : image}
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-semibold leading-snug">{order.product_name}</p>
            {order.is_custom && <span className="badge badge-outline badge-xs">{LABELS.customOrder}</span>}
          </div>
          <p className="text-xs text-base-content/60 mt-0.5">
            #{order.id} · {LABELS.orderedOn}: {formatDateTime(order.created_at)}
          </p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-sm">
            <OrderStatusBadge status={order.status} />
            <span className="text-base-content/70">{LABELS.quantity}: {order.quantity}</span>
            {hasPrice(order.total_amount) && (
              <span className="font-semibold">{formatPrice(order.total_amount)}</span>
            )}
          </div>
        </div>
      </div>

      <OrderProgress status={order.status} />

      {order.status === "Rejected" && order.rejection_reason && (
        <p className="text-sm text-error bg-error/10 rounded-lg px-3 py-2">
          {LABELS.reasonLabel}: {order.rejection_reason}
        </p>
      )}

      <div className="flex flex-wrap gap-2 justify-end">
        <Link to={`/messages?order=${order.id}`} className="btn btn-sm btn-ghost gap-1">
          <MessageCircleIcon className="size-4" />
          {LABELS.askAboutOrder}
        </Link>
        {order.status === "Placed" && (
          <button type="button" className="btn btn-sm btn-error btn-outline gap-1" onClick={() => onCancel(order)} disabled={cancelling}>
            <XCircleIcon className="size-4" />
            {LABELS.cancelOrder}
          </button>
        )}
      </div>
    </article>
  );
}

export default memo(CustomerOrderCard);
