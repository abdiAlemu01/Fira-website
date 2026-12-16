import { useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2Icon, ShoppingCartIcon } from "lucide-react";
import { LABELS } from "../../constants/labels";
import { formatPrice, hasPrice } from "../../lib/format";
import { usePlaceOrder } from "../../hooks/useOrders";
import { useAuthStore } from "../../store/useAuthStore";
import { useUiStore } from "../../store/useUiStore";
import Modal from "../ui/Modal";
import ProductImage from "../ui/ProductImage";
import QuantityStepper from "../ui/QuantityStepper";

function OrderForm({ product, onDone }) {
  const placeOrder = usePlaceOrder();
  const [quantity, setQuantity] = useState(1);
  const [placedOrder, setPlacedOrder] = useState(null);
  const priced = hasPrice(product.price);

  if (placedOrder) {
    return (
      <div className="text-center space-y-4 py-2">
        <CheckCircle2Icon className="size-14 text-success mx-auto" />
        <div>
          <h4 className="text-lg font-bold">{LABELS.orderSuccessTitle}</h4>
          <p className="text-sm text-base-content/70 mt-1">{LABELS.orderSuccessBody}</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2 justify-center">
          <Link to="/track-order" className="btn btn-primary" onClick={onDone}>
            {LABELS.viewMyOrders}
          </Link>
          <button type="button" className="btn btn-ghost" onClick={onDone}>
            {LABELS.continueShopping}
          </button>
        </div>
      </div>
    );
  }

  const handleSubmit = (event) => {
    event.preventDefault();
    if (placeOrder.isPending) return; // guards against double submits
    placeOrder.mutate({ productId: product.id, quantity }, { onSuccess: setPlacedOrder });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="flex gap-4 items-center">
        <div className="relative size-20 shrink-0 rounded-xl overflow-hidden bg-base-200 border border-base-300">
          <ProductImage src={product.image} alt={product.name} width={160} sizes="80px" className="p-1" />
        </div>
        <div className="min-w-0">
          <p className="font-semibold leading-snug line-clamp-2">{product.name}</p>
          <p className="text-sm text-base-content/70">
            {LABELS.unitPrice}: {formatPrice(product.price)}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-4">
        <span className="font-medium">{LABELS.quantity}</span>
        <QuantityStepper value={quantity} onChange={setQuantity} disabled={placeOrder.isPending} />
      </div>

      <div className="flex items-center justify-between rounded-xl bg-base-200 px-4 py-3">
        <span className="font-medium">{LABELS.total}</span>
        <span className="font-bold text-lg">
          {priced ? formatPrice(Number(product.price) * quantity) : LABELS.totalOnRequest}
        </span>
      </div>

      <button type="submit" className="btn btn-primary w-full" disabled={placeOrder.isPending}>
        {placeOrder.isPending ? <span className="loading loading-spinner loading-sm" /> : <ShoppingCartIcon className="size-5" />}
        {placeOrder.isPending ? LABELS.placingOrder : LABELS.placeOrder}
      </button>
    </form>
  );
}

// One global order dialog, opened from any product card or product page.
function OrderModal() {
  const product = useUiStore((s) => s.orderProduct);
  const closeOrderModal = useUiStore((s) => s.closeOrderModal);
  const isAdmin = useAuthStore((s) => s.user?.role === "admin");

  return (
    <Modal open={Boolean(product)} onClose={closeOrderModal} title={LABELS.orderModalTitle} size="max-w-md">
      {product &&
        (isAdmin ? (
          <p className="text-base-content/70">{LABELS.adminCannotOrder}</p>
        ) : (
          <OrderForm key={product.id} product={product} onDone={closeOrderModal} />
        ))}
    </Modal>
  );
}

export default OrderModal;
