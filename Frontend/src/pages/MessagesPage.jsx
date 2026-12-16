import { useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowLeftIcon, LogInIcon, MessageCircleIcon, PhoneIcon } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { getErrorMessage } from "../api/client";
import ChatWindow from "../components/chat/ChatWindow";
import ConversationList from "../components/chat/ConversationList";
import { EmptyState, ErrorState, LoadingState } from "../components/ui/StateViews";
import { LABELS } from "../constants/labels";
import { useConversations, useOpenConversation } from "../hooks/useChat";
import { queryKeys } from "../lib/queryClient";
import { useAuthStore } from "../store/useAuthStore";
import { useUiStore } from "../store/useUiStore";

const parseParamId = (value) => {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
};

function CustomerMessages({ orderId }) {
  const queryClient = useQueryClient();
  const userId = useAuthStore((s) => s.user?.id);
  const conversationsQuery = useConversations();
  const openConversation = useOpenConversation();
  const conversation = conversationsQuery.data?.[0];
  const needsConversation = conversationsQuery.isSuccess && !conversation;

  // First visit: create the customer's conversation with the admin team.
  const { mutate: open, isIdle } = openConversation;
  useEffect(() => {
    if (!needsConversation || !isIdle) return;
    open(userId, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.conversations(userId) }),
    });
  }, [needsConversation, isIdle, open, queryClient, userId]);

  if (openConversation.isError) {
    return <ErrorState message={getErrorMessage(openConversation.error)} onRetry={() => openConversation.reset()} />;
  }
  if (conversationsQuery.isError) {
    return <ErrorState message={getErrorMessage(conversationsQuery.error)} onRetry={() => conversationsQuery.refetch()} />;
  }
  if (!conversation) return <LoadingState label={LABELS.loadingMessages} />;

  return (
    <div className="card bg-base-100 shadow-lg border border-base-300/60 overflow-hidden">
      <ChatWindow
        conversationId={conversation.id}
        orderId={orderId}
        className="h-[70vh] min-h-[24rem]"
        header={
          <div className="flex items-center gap-3 px-4 py-3 border-b border-base-300 bg-base-100">
            <div className="size-10 rounded-full bg-primary/10 flex items-center justify-center">
              <MessageCircleIcon className="size-5 text-primary" />
            </div>
            <div>
              <h2 className="font-semibold">{LABELS.chatWithAdmin}</h2>
              <p className="text-xs text-base-content/60">{LABELS.customerChatHint}</p>
            </div>
          </div>
        }
      />
    </div>
  );
}

function AdminMessages({ searchParams, setSearchParams }) {
  const queryClient = useQueryClient();
  const userId = useAuthStore((s) => s.user?.id);
  const conversationsQuery = useConversations();
  const openConversation = useOpenConversation();
  const conversations = conversationsQuery.data || [];

  const activeId = parseParamId(searchParams.get("conversation"));
  const customerParam = parseParamId(searchParams.get("customer"));
  const orderId = parseParamId(searchParams.get("order"));
  const active = conversations.find((c) => c.id === activeId);

  // "Message this customer" links arrive with ?customer=ID: open (or create)
  // their conversation once, then switch to ?conversation=ID.
  const openedFor = useRef(null);
  const { mutate: openFor } = openConversation;
  useEffect(() => {
    if (!customerParam || openedFor.current === customerParam) return;
    openedFor.current = customerParam;
    openFor(customerParam, {
      onSuccess: (conversation) => {
        queryClient.invalidateQueries({ queryKey: queryKeys.conversations(userId) });
        setSearchParams((params) => {
          params.delete("customer");
          params.set("conversation", String(conversation.id));
          return params;
        }, { replace: true });
      },
    });
  }, [customerParam, openFor, queryClient, setSearchParams, userId]);

  const select = (conversation) =>
    setSearchParams(conversation ? { conversation: String(conversation.id) } : {});

  if (conversationsQuery.isPending || openConversation.isPending) return <LoadingState label={LABELS.loadingMessages} />;
  if (conversationsQuery.isError) {
    return <ErrorState message={getErrorMessage(conversationsQuery.error)} onRetry={() => conversationsQuery.refetch()} />;
  }

  return (
    <div className="card bg-base-100 shadow-lg border border-base-300/60 overflow-hidden">
      {openConversation.isError && (
        <div className="p-3">
          <ErrorState message={getErrorMessage(openConversation.error)} />
        </div>
      )}
      <div className="grid md:grid-cols-[18rem_minmax(0,1fr)] h-[75vh] min-h-[26rem]">
        <div className={`border-r border-base-300 min-h-0 ${active ? "hidden md:flex md:flex-col" : "flex flex-col"}`}>
          <ConversationList
            conversations={conversations}
            activeId={activeId}
            onSelect={select}
            currentUserId={userId}
          />
        </div>

        {active ? (
          <ChatWindow
            conversationId={active.id}
            orderId={orderId}
            className="min-h-0"
            header={
              <div className="flex items-center gap-2 px-3 py-2 border-b border-base-300 bg-base-100">
                <button type="button" className="btn btn-ghost btn-sm btn-circle md:hidden" onClick={() => select(null)} aria-label={LABELS.back}>
                  <ArrowLeftIcon className="size-5" />
                </button>
                <div className="min-w-0">
                  <p className="font-semibold truncate">{active.customer_name}</p>
                  <a href={`tel:${active.customer_phone}`} className="text-xs text-base-content/60 inline-flex items-center gap-1 hover:text-primary">
                    <PhoneIcon className="size-3" /> {active.customer_phone}
                  </a>
                </div>
              </div>
            }
          />
        ) : (
          <div className="hidden md:flex">
            <EmptyState icon={MessageCircleIcon} title={LABELS.selectCustomer} description={LABELS.pickConversation} className="m-auto" />
          </div>
        )}
      </div>
    </div>
  );
}

function MessagesPage() {
  const user = useAuthStore((s) => s.user);
  const openAuthModal = useUiStore((s) => s.openAuthModal);
  const [searchParams, setSearchParams] = useSearchParams();
  const orderId = parseParamId(searchParams.get("order"));

  return (
    <div className="max-w-6xl w-full mx-auto px-3 sm:px-4 py-6 sm:py-10 flex-1">
      <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-3 mb-5">
        <MessageCircleIcon className="size-7 text-primary" />
        {user?.role === "admin" ? LABELS.adminChatTitle : LABELS.messagesTitle}
      </h1>

      {!user ? (
        <div className="card bg-base-100 shadow-lg">
          <EmptyState
            icon={LogInIcon}
            title={LABELS.signInToContinue}
            description={LABELS.messagesSignIn}
            action={
              <button type="button" className="btn btn-primary" onClick={() => openAuthModal("login")}>
                {LABELS.signIn}
              </button>
            }
          />
        </div>
      ) : user.role === "admin" ? (
        <AdminMessages searchParams={searchParams} setSearchParams={setSearchParams} />
      ) : (
        <CustomerMessages orderId={orderId} />
      )}
    </div>
  );
}

export default MessagesPage;
