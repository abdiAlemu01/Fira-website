import { Fragment, useEffect, useRef } from "react";
import { AlertCircleIcon, CheckCheckIcon, CheckIcon, ClockIcon, RotateCwIcon } from "lucide-react";
import { LABELS } from "../../constants/labels";
import { formatDayLabel, formatTime, isSameDay } from "../../lib/format";

function DeliveryStatus({ message, onRetry }) {
  if (message.localStatus === "sending") {
    return (
      <span className="inline-flex items-center gap-1">
        <ClockIcon className="size-3" /> {LABELS.sending}
      </span>
    );
  }
  if (message.localStatus === "failed") {
    return (
      <button type="button" className="inline-flex items-center gap-1 underline font-semibold" onClick={() => onRetry(message)}>
        <AlertCircleIcon className="size-3" /> {LABELS.sendFailed} · <RotateCwIcon className="size-3" /> {LABELS.retry}
      </button>
    );
  }
  return message.read_at ? (
    <span className="inline-flex items-center gap-1" title={LABELS.seen}>
      <CheckCheckIcon className="size-3" /> {LABELS.seen}
    </span>
  ) : (
    <span className="inline-flex items-center gap-1" title={LABELS.sent}>
      <CheckIcon className="size-3" />
    </span>
  );
}

// Scrollable list of chat bubbles with day separators, sender names,
// timestamps and delivery state for the current user's messages.
function MessageThread({ messages, currentUserId, onRetry, emptyText = LABELS.noMessages, className = "" }) {
  const endRef = useRef(null);
  const lastId = messages[messages.length - 1]?.id;

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [lastId]);

  if (messages.length === 0) {
    return (
      <div className={`flex items-center justify-center text-sm text-base-content/50 text-center p-6 ${className}`}>
        {emptyText}
      </div>
    );
  }

  return (
    <div className={`overflow-y-auto p-3 sm:p-4 space-y-1 ${className}`} aria-live="polite">
      {messages.map((message, index) => {
        const previous = messages[index - 1];
        const isMine = message.sender_id === currentUserId;
        const showDay = !previous || !isSameDay(previous.created_at, message.created_at);
        const showSender = !isMine && (!previous || previous.sender_id !== message.sender_id || showDay);
        const failed = message.localStatus === "failed";

        return (
          <Fragment key={message.id}>
            {showDay && (
              <div className="flex justify-center py-2">
                <span className="badge badge-ghost badge-sm">{formatDayLabel(message.created_at)}</span>
              </div>
            )}
            <div className={`flex ${isMine ? "justify-end" : "justify-start"} ${showSender ? "pt-2" : ""}`}>
              <div
                className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-3 py-2 text-sm shadow-sm ${
                  isMine
                    ? `${failed ? "bg-error/80 text-error-content" : "bg-primary text-primary-content"} rounded-br-sm`
                    : "bg-base-100 border border-base-300 rounded-bl-sm"
                } ${message.localStatus === "sending" ? "opacity-70" : ""}`}
              >
                {showSender && (
                  <p className="text-[11px] font-semibold opacity-70 mb-0.5">
                    {message.sender_name} · {message.sender_role === "admin" ? LABELS.roleAdmin : LABELS.roleCustomer}
                  </p>
                )}
                {message.order_id && (
                  <p className="text-[11px] font-medium opacity-80 mb-1">{LABELS.aboutOrder(message.order_id)}</p>
                )}
                <p className="whitespace-pre-wrap break-words">{message.body}</p>
                <p className={`text-[10px] mt-1 flex items-center gap-2 ${isMine ? "justify-end opacity-80" : "opacity-60"}`}>
                  <span>{formatTime(message.created_at)}</span>
                  {isMine && <DeliveryStatus message={message} onRetry={onRetry} />}
                </p>
              </div>
            </div>
          </Fragment>
        );
      })}
      <div ref={endRef} />
    </div>
  );
}

export default MessageThread;
