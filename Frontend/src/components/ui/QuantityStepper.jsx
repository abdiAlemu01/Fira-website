import { MinusIcon, PlusIcon } from "lucide-react";
import { LABELS } from "../../constants/labels";

function QuantityStepper({ value, onChange, min = 1, max = 99, disabled = false }) {
  const clamp = (n) => Math.min(max, Math.max(min, n));
  return (
    <div className="join" role="group" aria-label={LABELS.quantity}>
      <button
        type="button"
        className="btn join-item"
        onClick={() => onChange(clamp(value - 1))}
        disabled={disabled || value <= min}
        aria-label={LABELS.decreaseQuantity}
      >
        <MinusIcon className="size-4" />
      </button>
      <input
        type="number"
        inputMode="numeric"
        className="input input-bordered join-item w-20 text-center font-semibold"
        value={value}
        min={min}
        max={max}
        disabled={disabled}
        aria-label={LABELS.quantity}
        onChange={(event) => {
          const next = Number.parseInt(event.target.value, 10);
          onChange(Number.isNaN(next) ? min : clamp(next));
        }}
      />
      <button
        type="button"
        className="btn join-item"
        onClick={() => onChange(clamp(value + 1))}
        disabled={disabled || value >= max}
        aria-label={LABELS.increaseQuantity}
      >
        <PlusIcon className="size-4" />
      </button>
    </div>
  );
}

export default QuantityStepper;
