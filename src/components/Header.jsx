import { LogoMark } from './Icons'
import LanguageSelector from './LanguageSelector'
import VoiceToggle from './VoiceToggle'
import ClearButton from './ClearButton'

export default function Header({ t, langCode, onLanguage, voiceOutput, onVoiceToggle, onClearChat }) {
  return (
    <header className="header">
      <div className="brand">
        <LogoMark />
        <span>LUFFY AI</span>
      </div>
      <div className="controls">
        <LanguageSelector t={t} value={langCode} onChange={onLanguage} />
        <VoiceToggle t={t} on={voiceOutput} onToggle={onVoiceToggle} />
        <ClearButton t={t} onClear={onClearChat} />
      </div>
    </header>
  )
}
