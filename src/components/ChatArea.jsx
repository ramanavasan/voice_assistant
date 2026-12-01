import { useEffect, useRef } from 'react'
import MessageBubble from './MessageBubble'

export default function ChatArea({ t, messages, onPick }) {
  const endRef = useRef(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages])

  return (
    <main className="chat" aria-live="polite">
      <div className="chat-inner">
        <MessageBubble role="assistant" text={t.greeting} />
        {messages.length === 0 && (
          <div className="chips">
            {t.suggestions.map((s) => (
              <button key={s} className="chip" onClick={() => onPick(s)}>{s}</button>
            ))}
          </div>
        )}
        {messages.map((m) => (
          <MessageBubble key={m.id} role={m.role} text={m.text} />
        ))}
        <div ref={endRef} />
      </div>
    </main>
  )
}
