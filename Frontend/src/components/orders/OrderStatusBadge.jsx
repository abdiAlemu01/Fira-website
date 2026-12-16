import { getStatusBadgeClass } from "../../lib/orderStatus";
import { getStatusLabel } from "../../constants/labels";

function OrderStatusBadge({ status, className = "" }) {
  return (
    <span className={`badge badge-sm ${getStatusBadgeClass(status)} ${className}`}>
      {getStatusLabel(status)}
    </span>
  );
}

export default OrderStatusBadge;
