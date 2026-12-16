import { useMessages, useSendMessage } from "../../hooks/useChat";
import { LABELS } from "../../constants/labels";
import { useAuthStore } from "../../store/useAuthStore";
import { ErrorState, LoadingState } from "../ui/StateViews";
import MessageComposer from "./MessageComposer";
import MessageThread from "./MessageThread";

// Thread + composer for one conversation. `orderId` attaches an order
// reference to messages sent from here.
function ChatWindow({ conversationId, orderId = null, header, className = "" }) {
  const userId = useAuthStore((s) => s.user?.id);
  const messagesQuery = useMessages(conversationId);
  const sendMessage = useSendMessage(conversationId);

  const handleSend = (body) => sendMessage.mutate({ body, orderId });
  const handleRetry = (message) =>
    sendMessage.mutate({ body: message.body, orderId: message.order_id, retryOf: message.id });

  return (
    <div className={`flex flex-col min-h-0 bg-base-200/40 ${className}`}>
      {header}
      {messagesQuery.isPending ? (
        <LoadingState label={LABELS.loadingMessages} className="flex-1" />
      ) : messagesQuery.isError ? (
        <div className="p-4 flex-1">
          <ErrorState message={LABELS.genericError} onRetry={() => messagesQuery.refetch()} retrying={messagesQuery.isFetching} />
        </div>
      ) : (
        <MessageThread
          messages={messagesQuery.data}
          currentUserId={userId}
          onRetry={handleRetry}
          className="flex-1 min-h-0"
        />
      )}
      <MessageComposer
        key={conversationId}
        onSend={handleSend}
        disabled={!conversationId || messagesQuery.isPending}
        contextLabel={orderId ? LABELS.aboutOrder(orderId) : null}
      />
    </div>
  );
}

export default ChatWindow;
