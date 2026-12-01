import MicButton from './MicButton'
import ChatInput from './ChatInput'

export default function Dock({ t, voice, busy, draft, onDraft, onSend, onMic, aiConnected }) {
  let status = voice.supported ? t.micIdle : t.micUnsupported
  if (voice.error === 'denied') status = t.micDenied
  else if (voice.error === 'failed') status = t.micFailed
  else if (voice.listening) status = voice.interim || t.micListening

  return (
    <footer className="dock">
      <MicButton listening={voice.listening} disabled={!voice.supported || busy}
        label={voice.listening ? t.micListening : t.micIdle} onClick={onMic} />
      <div className="status-area">
        <p className={`status${voice.listening ? ' live' : ''}`} role="status">{status}</p>
        <span className={`ai-status-badge${aiConnected ? ' connected' : ''}`}>
          <span className={`ai-status-dot${aiConnected ? ' online' : ''}`} aria-hidden="true" />
          <span>{aiConnected ? (t.aiConnected || 'AI connected') : (t.aiNotConnected || 'AI not connected')}</span>
        </span>
      </div>
      <ChatInput t={t} value={draft} disabled={busy} onChange={onDraft} onSubmit={() => onSend(draft)} />
    </footer>
  )
}
