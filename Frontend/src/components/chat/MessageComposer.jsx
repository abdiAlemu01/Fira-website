import { useState } from "react";
import { SendIcon } from "lucide-react";
import { LABELS } from "../../constants/labels";

const MAX_LENGTH = 2000;

// Message input: Enter sends, Shift+Enter adds a new line.
function MessageComposer({ onSend, disabled = false, initialText = "", contextLabel }) {
  const [text, setText] = useState(initialText);

  const submit = () => {
    const body = text.trim();
    if (!body || disabled) return;
    onSend(body);
    setText("");
  };

  return (
    <form
      className="border-t border-base-300 p-2 sm:p-3 bg-base-100"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      {contextLabel && <div className="badge badge-outline badge-sm mb-2">{contextLabel}</div>}
      <div className="flex items-end gap-2">
        <textarea
          className="textarea textarea-bordered flex-1 min-h-[2.75rem] max-h-32 leading-snug resize-none"
          rows={1}
          placeholder={LABELS.typeMessage}
          value={text}
          maxLength={MAX_LENGTH}
          disabled={disabled}
          aria-label={LABELS.typeMessage}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              submit();
            }
          }}
        />
        <button type="submit" className="btn btn-primary btn-square" disabled={disabled || !text.trim()} aria-label={LABELS.send}>
          <SendIcon className="size-5" />
        </button>
      </div>
      <p className="hidden sm:block text-[10px] text-base-content/50 mt-1">{LABELS.composerHint}</p>
    </form>
  );
}

export default MessageComposer;
