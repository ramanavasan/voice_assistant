import { VolumeOffIcon, VolumeOnIcon } from './Icons'

export default function VoiceToggle({ t, on, onToggle }) {
  return (
    <button className="toggle" aria-pressed={on} onClick={onToggle}>
      {on ? <VolumeOnIcon /> : <VolumeOffIcon />}
      <span>{on ? t.voiceOn : t.voiceOff}</span>
    </button>
  )
}
