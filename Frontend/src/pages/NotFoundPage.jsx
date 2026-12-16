import { Link } from "react-router-dom";
import { CompassIcon } from "lucide-react";
import { EmptyState } from "../components/ui/StateViews";
import { LABELS } from "../constants/labels";

function NotFoundPage() {
  return (
    <div className="flex-1 flex items-center justify-center px-4 py-16">
      <EmptyState
        icon={CompassIcon}
        title={LABELS.notFoundTitle}
        description={LABELS.notFoundBody}
        action={<Link to="/" className="btn btn-primary">{LABELS.goHome}</Link>}
      />
    </div>
  );
}

export default NotFoundPage;
