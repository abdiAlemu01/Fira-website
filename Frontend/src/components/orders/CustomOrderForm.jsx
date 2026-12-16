import { useState } from "react";
import { PlusCircleIcon } from "lucide-react";
import { LABELS } from "../../constants/labels";
import { usePlaceOrder } from "../../hooks/useOrders";
import QuantityStepper from "../ui/QuantityStepper";

// "Request something that isn't in the shop" form.
function CustomOrderForm() {
  const placeOrder = usePlaceOrder();
  const [productName, setProductName] = useState("");
  const [quantity, setQuantity] = useState(1);

  const handleSubmit = (event) => {
    event.preventDefault();
    const name = productName.trim();
    if (!name || placeOrder.isPending) return;
    placeOrder.mutate(
      { customProductName: name, quantity },
      {
        onSuccess: () => {
          setProductName("");
          setQuantity(1);
        },
      }
    );
  };

  return (
    <div className="card bg-base-100 shadow-lg border border-base-300/60">
      <div className="card-body p-4 sm:p-6">
        <h2 className="card-title text-lg sm:text-xl gap-2">
          <PlusCircleIcon className="size-6 text-primary" />
          {LABELS.customOrderTitle}
        </h2>
        <p className="text-sm text-base-content/70">{LABELS.customOrderHint}</p>
        <form onSubmit={handleSubmit} className="mt-2 space-y-3">
          <label className="form-control w-full">
            <div className="label py-1">
              <span className="label-text font-medium">{LABELS.customOrderName}</span>
            </div>
            <input
              type="text"
              className="input input-bordered w-full"
              placeholder={LABELS.customOrderPlaceholder}
              value={productName}
              maxLength={255}
              onChange={(e) => setProductName(e.target.value)}
              required
            />
          </label>
          <div className="flex items-center justify-between gap-3">
            <span className="font-medium text-sm">{LABELS.quantity}</span>
            <QuantityStepper value={quantity} onChange={setQuantity} disabled={placeOrder.isPending} />
          </div>
          <button type="submit" className="btn btn-primary w-full" disabled={placeOrder.isPending || !productName.trim()}>
            {placeOrder.isPending ? <span className="loading loading-spinner loading-sm" /> : LABELS.customOrderSubmit}
          </button>
        </form>
      </div>
    </div>
  );
}

export default CustomOrderForm;
