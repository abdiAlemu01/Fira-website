import { useMemo, useState } from "react";
import { SearchIcon } from "lucide-react";
import { LABELS } from "../../constants/labels";
import { formatShortTimestamp } from "../../lib/format";

// Admin conversation list: search by name/phone, last message preview,
// time and unread badge.
function ConversationList({ conversations, activeId, onSelect, currentUserId }) {
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return conversations;
    return conversations.filter(
      (c) => c.customer_name?.toLowerCase().includes(term) || c.customer_phone?.includes(term)
    );
  }, [conversations, search]);

  return (
    <div className="flex flex-col min-h-0 h-full">
      <div className="p-2 border-b border-base-300">
        <label className="input input-bordered input-sm flex items-center gap-2">
          <SearchIcon className="size-4 opacity-60" />
          <input
            type="search"
            className="grow"
            placeholder={LABELS.searchConversations}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
      </div>
      <ul className="overflow-y-auto flex-1 min-h-0">
        {filtered.length === 0 ? (
          <li className="p-6 text-center text-sm text-base-content/60">
            {conversations.length === 0 ? LABELS.noConversations : LABELS.noConversationMatch}
          </li>
        ) : (
          filtered.map((conversation) => {
            const active = conversation.id === activeId;
            const unread = conversation.unread_count > 0;
            const lastFromMe = conversation.last_message_sender_id === currentUserId;
            return (
              <li key={conversation.id}>
                <button
                  type="button"
                  onClick={() => onSelect(conversation)}
                  className={`w-full text-left px-3 py-3 flex gap-3 items-start border-b border-base-300/60 transition-colors ${
                    active ? "bg-primary/10" : "hover:bg-base-200"
                  }`}
                  aria-current={active}
                >
                  <div className="avatar placeholder shrink-0">
                    <div className="bg-neutral text-neutral-content rounded-full w-10">
                      <span className="text-sm">{conversation.customer_name?.charAt(0)?.toUpperCase() || "?"}</span>
                    </div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className={`truncate text-sm ${unread ? "font-bold" : "font-medium"}`}>{conversation.customer_name}</p>
                      {conversation.last_message_at && (
                        <span className="text-[10px] text-base-content/50 shrink-0">
                          {formatShortTimestamp(conversation.last_message_at)}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <p className={`text-xs truncate ${unread ? "text-base-content" : "text-base-content/60"}`}>
                        {conversation.last_message
                          ? `${lastFromMe ? `${LABELS.you}: ` : ""}${conversation.last_message}`
                          : conversation.customer_phone}
                      </p>
                      {unread && <span className="badge badge-primary badge-sm shrink-0">{conversation.unread_count}</span>}
                    </div>
                  </div>
                </button>
              </li>
            );
          })
        )}
      </ul>
    </div>
  );
}

export default ConversationList;
