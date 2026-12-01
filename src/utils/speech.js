// Voice output using the browser's built-in speech synthesis (free, no API key).
// Swap for a cloud text-to-speech service later if you want a more natural voice.
const synth = typeof window !== 'undefined' ? window.speechSynthesis : null

export function speak(text, lang) {
  if (!synth || !text) return
  synth.cancel()
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = lang
  synth.speak(utterance)
}

export function stopSpeaking() {
  synth?.cancel()
}
