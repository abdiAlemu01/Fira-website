import { InboxIcon, PhoneIcon, Trash2Icon } from "lucide-react";
import { getErrorMessage } from "../../api/client";
import { LABELS } from "../../constants/labels";
import { useContactMessages, useDeleteContactMessage } from "../../hooks/useAdminData";
import { formatDateTime } from "../../lib/format";
import { EmptyState, ErrorState, LoadingState } from "../ui/StateViews";

function ContactMessagesPanel() {
  const messagesQuery = useContactMessages();
  const deleteMessage = useDeleteContactMessage();
  const messages = messagesQuery.data || [];

  return (
    <section className="card bg-base-100 shadow-lg border border-base-300/60">
      <div className="card-body p-4 sm:p-6">
        <div className="flex items-center gap-3 mb-2">
          <div className="size-11 rounded-2xl bg-accent/10 flex items-center justify-center">
            <InboxIcon className="size-6 text-accent" />
          </div>
          <div>
            <h2 className="text-xl font-bold">{LABELS.contactMessagesTitle}</h2>
            <p className="text-base-content/60 text-sm">{LABELS.contactMessagesHint}</p>
          </div>
        </div>

        {messagesQuery.isPending ? (
          <LoadingState />
        ) : messagesQuery.isError ? (
          <ErrorState message={getErrorMessage(messagesQuery.error)} onRetry={() => messagesQuery.refetch()} />
        ) : messages.length === 0 ? (
          <EmptyState icon={InboxIcon} title={LABELS.contactMessagesEmpty} />
        ) : (
          <ul className="space-y-3 max-h-[32rem] overflow-y-auto pr-1">
            {messages.map((msg) => (
              <li key={msg.id} className="rounded-2xl border border-base-300 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-bold">{msg.name}</p>
                    <a href={`tel:${msg.phone}`} className="text-sm text-base-content/70 inline-flex items-center gap-1 hover:text-primary">
                      <PhoneIcon className="size-3" /> {msg.phone}
                    </a>
                    <p className="text-xs text-base-content/50">{formatDateTime(msg.created_at)}</p>
                  </div>
                  <button
                    type="button"
                    className="btn btn-sm btn-ghost text-error"
                    disabled={deleteMessage.isPending && deleteMessage.variables === msg.id}
                    onClick={() => {
                      if (window.confirm(LABELS.confirmDeleteMessage)) deleteMessage.mutate(msg.id);
                    }}
                    aria-label={`${LABELS.delete}: ${msg.name}`}
                  >
                    <Trash2Icon className="size-4" />
                  </button>
                </div>
                <p className="bg-base-200 rounded-xl p-3 mt-2 text-sm whitespace-pre-wrap break-words">{msg.message}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

export default ContactMessagesPanel;
