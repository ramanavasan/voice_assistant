import { useCallback, useEffect, useRef, useState } from 'react'

// Voice input using the browser's built-in recognition (Chrome, Edge, Safari).
// Swap for a cloud speech-to-text service later without touching the UI.
const Recognition =
  typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null

export default function useSpeechRecognition({ lang, onFinal }) {
  const [listening, setListening] = useState(false)
  const [interim, setInterim] = useState('')
  const [error, setError] = useState('')
  const recRef = useRef(null)
  const onFinalRef = useRef(onFinal)

  useEffect(() => {
    onFinalRef.current = onFinal
  }, [onFinal])

  useEffect(() => () => recRef.current?.abort(), [])

  const start = useCallback(() => {
    if (!Recognition) return
    setError('')
    const rec = new Recognition()
    rec.lang = lang
    rec.interimResults = true
    rec.continuous = false
    rec.onstart = () => setListening(true)
    rec.onresult = (event) => {
      let finalText = ''
      let interimText = ''
      for (const result of event.results) {
        if (result.isFinal) finalText += result[0].transcript
        else interimText += result[0].transcript
      }
      setInterim(interimText)
      if (finalText.trim()) onFinalRef.current(finalText.trim())
    }
    rec.onerror = (event) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') setError('denied')
      else if (event.error !== 'no-speech' && event.error !== 'aborted') setError('failed')
    }
    rec.onend = () => {
      setListening(false)
      setInterim('')
    }
    recRef.current = rec
    rec.start()
  }, [lang])

  const stop = useCallback(() => recRef.current?.stop(), [])

  return { supported: Boolean(Recognition), listening, interim, error, start, stop }
}
