import { useCallback, useEffect, useRef, useState } from 'react'
import Header from './components/Header'
import ChatArea from './components/ChatArea'
import Dock from './components/Dock'
import useSpeechRecognition from './hooks/useSpeechRecognition'
import { LANGUAGES } from './constants/languages'
import { askLuffy, NotConnectedError } from './services/assistantService'
import { speak, stopSpeaking } from './utils/speech'

export default function App() {
  const [langCode, setLangCode] = useState('en')
  const [voiceOutput, setVoiceOutput] = useState(true)
  const [messages, setMessages] = useState([])
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [aiConnected, setAiConnected] = useState(false)
  const nextId = useRef(0)
  const messagesRef = useRef(messages)
  messagesRef.current = messages

  useEffect(() => {
    fetch('http://localhost:5000/api/health')
      .then((r) => r.json())
      .then((d) => setAiConnected(d.status === 'ok'))
      .catch(() => setAiConnected(false))
  }, [])

  const lang = LANGUAGES.find((l) => l.code === langCode)
  const t = lang.strings

  const add = (role, text) =>
    setMessages((prev) => [...prev, { id: nextId.current++, role, text }])

  const send = useCallback(async (text) => {
    const message = text.trim()
    if (!message || busy) return
    stopSpeaking()
    setDraft('')
    setBusy(true)
    const history = messagesRef.current
    add('user', message)
    try {
      const reply = await askLuffy({ message, language: lang.code, history })
      add('assistant', reply)
      if (voiceOutput) speak(reply, lang.speech)
    } catch (err) {
      if (!(err instanceof NotConnectedError)) {
        add('system', err.message || t.error)
      }
    } finally {
      setBusy(false)
    }
  }, [busy, lang, t, voiceOutput])

  const voice = useSpeechRecognition({ lang: lang.speech, onFinal: send })

  const handleClearChat = useCallback(() => {
    stopSpeaking()
    voice.stop()
    setMessages([])
    setDraft('')
  }, [voice])

  const handleMic = () => {
    if (voice.listening) return voice.stop()
    stopSpeaking()
    voice.start()
  }

  const handleVoiceToggle = () => {
    if (voiceOutput) stopSpeaking()
    setVoiceOutput((on) => !on)
  }

  return (
    <div className="app">
      <Header t={t} langCode={langCode} onLanguage={setLangCode}
        voiceOutput={voiceOutput} onVoiceToggle={handleVoiceToggle}
        onClearChat={handleClearChat} />
      <ChatArea t={t} messages={messages} onPick={setDraft} />
      <Dock t={t} voice={voice} busy={busy} draft={draft}
        onDraft={setDraft} onSend={send} onMic={handleMic}
        aiConnected={aiConnected} />
    </div>
  )
}
