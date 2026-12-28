import { Icon } from "@/components/ui/Icon";
import { useJourney } from "@/hooks/useJourney";
import { useLanguage } from "@/hooks/useLanguage";
import { apiConfigured } from "@/services/api";
import type { Layer } from "@/types/journey";
import { useAssistant } from "./useAssistant";

function AssistantText({ text }: { text: string }) {
  // Gemini may escape Markdown markers. Render a deliberately small, safe
  // subset instead of injecting provider content as HTML.
  const normalized = text.replace(/\\([*_`])/g, "$1");
  return (
    <div className="assistant-rich-text" dir="auto">
      {normalized.split(/\n+/).map((line, lineIndex) => (
        <p key={`${lineIndex}-${line}`}>
          {line.split(/(\*\*[^*]+\*\*)/g).map((part, partIndex) => (
            part.startsWith("**") && part.endsWith("**")
              ? <strong key={partIndex}>{part.slice(2, -2)}</strong>
              : part
          ))}
        </p>
      ))}
    </div>
  );
}

export function ChatPanel({ open, onClose, onLayer }: { open: boolean; onClose: () => void; onLayer: (layer: Layer) => void }) {
  const { trip, selected } = useJourney();
  const { text } = useLanguage();
  const { messages, value, setValue, status, pending, send } = useAssistant(trip, selected);
  return (
    <aside id="workspace-companion" className={`workspace-chat ${open ? "open" : ""}`} hidden={!open} aria-label={text.companion.label}>
      <header>
        <div className="assistant-avatar">
          <Icon name="spark" size={16} />
        </div>
        <div>
          <strong>{text.companion.name}</strong>
          <span>
            <i /> {apiConfigured ? text.companion.service : text.companion.preview}
          </span>
        </div>
        <button onClick={onClose} aria-label={text.companion.close}>
          <Icon name="close" size={17} />
        </button>
      </header>
      <div className="workspace-messages" aria-live="polite">
        <div className="bubble ai">
          {apiConfigured
            ? text.companion.introLive
            : text.companion.introPreview}
        </div>
        {messages.map((message, i) => (
          // A question and its answer are now in whatever language each was written
          // in, so each bubble reads in its own direction rather than the page's.
          <div className={`bubble ${message.author}`} key={i} dir="auto">
            {message.author === "ai" ? <AssistantText text={message.text} /> : message.text}
          </div>
        ))}
        {(pending || status) && <p role="status" className="text-sm text-(--indigo)">{pending ? text.companion.waiting : status}</p>}
      </div>
      <div className="suggested-prompts">
        <button onClick={() => onLayer("food")}>{text.companion.moreFood}</button>
        <button onClick={() => onLayer("history")}>{text.companion.preferHistory}</button>
      </div>
      <form className="workspace-composer" onSubmit={(event) => { event.preventDefault(); void send(value); }}>
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          maxLength={1000}
          disabled={!apiConfigured || pending}
          aria-label={text.companion.composerLabel}
          placeholder={apiConfigured ? text.companion.composerPlaceholder : text.companion.unavailable}
        />
        <button type="submit" disabled={!apiConfigured || pending || !value.trim()} aria-label={text.companion.send}>
          <Icon name="send" size={16} />
        </button>
      </form>
    </aside>
  );
}
