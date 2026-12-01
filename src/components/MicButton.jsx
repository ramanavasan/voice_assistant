import { MicIcon, StopIcon } from './Icons'

export default function MicButton({ listening, disabled, label, onClick }) {
  return (
    <button className={`mic${listening ? ' listening' : ''}`} onClick={onClick}
      disabled={disabled} aria-label={label} aria-pressed={listening}>
      <span className="ring" /><span className="ring" /><span className="ring" />
      {listening ? <StopIcon /> : <MicIcon />}
    </button>
  )
}
