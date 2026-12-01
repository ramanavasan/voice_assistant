import { ClearIcon } from './Icons'

export default function ClearButton({ t, onClear }) {
  return (
    <button
      type="button"
      className="toggle clear-btn"
      onClick={onClear}
      title={t.clearChat}
      aria-label={t.clearChat}
    >
      <ClearIcon />
      <span>{t.clearChat}</span>
    </button>
  )
}
