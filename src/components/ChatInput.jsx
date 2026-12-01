import { SendIcon } from './Icons'

export default function ChatInput({ t, value, disabled, onChange, onSubmit }) {
  const handleSubmit = (event) => {
    event.preventDefault()
    onSubmit()
  }

  return (
    <form className="input-row" onSubmit={handleSubmit}>
      <input value={value} onChange={(e) => onChange(e.target.value)}
        placeholder={t.placeholder} aria-label={t.placeholder} />
      <button className="send" type="submit" disabled={disabled || !value.trim()} aria-label={t.send}>
        <SendIcon />
      </button>
    </form>
  )
}
