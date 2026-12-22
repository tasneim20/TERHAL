import { Icon } from "@/components/ui/Icon";
import { useJourney } from "@/hooks/useJourney";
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
  const { messages, value, setValue, status, pending, send } = useAssistant(trip, selected);
  return (
    <aside id="workspace-companion" className={`workspace-chat ${open ? "open" : ""}`} hidden={!open} aria-label="TERHAL companion">
      <header>
        <div className="assistant-avatar">
          <Icon name="spark" size={16} />
        </div>
        <div>
          <strong>Terhal companion</strong>
          <span>
            <i /> {apiConfigured ? "Assistant service" : "Preview · no live AI"}
          </span>
        </div>
        <button onClick={onClose} aria-label="Close companion">
          <Icon name="close" size={17} />
        </button>
      </header>
      <div className="workspace-messages" aria-live="polite">
        <div className="bubble ai">
          {apiConfigured
            ? "Ask about your selected layer or destination."
            : "Explore the route on the map. The shortcuts below switch your map layer without using AI."}
        </div>
        {messages.map((message, i) => (
          <div className={`bubble ${message.author}`} key={i}>
            {message.author === "ai" ? <AssistantText text={message.text} /> : message.text}
          </div>
        ))}
        {(pending || status) && <p role="status" className="text-sm text-(--indigo)">{pending ? "Waiting for a reply…" : status}</p>}
      </div>
      <div className="suggested-prompts">
        <button onClick={() => onLayer("food")}>More local food</button>
        <button onClick={() => onLayer("history")}>Prefer history</button>
      </div>
      <form className="workspace-composer" onSubmit={(event) => { event.preventDefault(); void send(value); }}>
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          maxLength={1000}
          disabled={!apiConfigured || pending}
          aria-label="Message the TERHAL companion"
          placeholder={apiConfigured ? "Adjust your journey…" : "Live assistant unavailable"}
        />
        <button type="submit" disabled={!apiConfigured || pending || !value.trim()} aria-label="Send message">
          <Icon name="send" size={16} />
        </button>
      </form>
    </aside>
  );
}
