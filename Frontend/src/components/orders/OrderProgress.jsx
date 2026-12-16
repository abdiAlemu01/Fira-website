import { CheckIcon, XIcon } from "lucide-react";
import { LABELS, STATUS_HINTS, getStatusLabel } from "../../constants/labels";

// Three-step tracker: placed → under review → accepted/rejected.
function OrderProgress({ status }) {
  const reviewed = status === "Accepted" || status === "Rejected";
  const rejected = status === "Rejected";

  const steps = [
    { label: LABELS.stepPlaced, done: true },
    { label: LABELS.stepReview, done: reviewed, current: !reviewed },
    { label: reviewed ? getStatusLabel(status) : LABELS.stepDone, done: reviewed, failed: rejected },
  ];

  return (
    <div>
      <ul className="steps steps-horizontal w-full text-xs">
        {steps.map((step) => (
          <li
            key={step.label}
            data-content={step.failed ? "✕" : step.done ? "✓" : "●"}
            className={`step ${step.failed ? "step-error" : step.done || step.current ? "step-primary" : ""}`}
          >
            <span className={step.current ? "font-semibold" : ""}>{step.label}</span>
          </li>
        ))}
      </ul>
      <p className={`text-xs mt-1 flex items-center gap-1 ${rejected ? "text-error" : "text-base-content/70"}`}>
        {reviewed && (rejected ? <XIcon className="size-3" /> : <CheckIcon className="size-3 text-success" />)}
        {STATUS_HINTS[status]}
      </p>
    </div>
  );
}

export default OrderProgress;
