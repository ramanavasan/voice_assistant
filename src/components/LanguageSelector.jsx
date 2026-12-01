import { LANGUAGES } from '../constants/languages'

export default function LanguageSelector({ t, value, onChange }) {
  return (
    <div className="seg" role="radiogroup" aria-label={t.language}>
      {LANGUAGES.map((lang) => (
        <button key={lang.code} role="radio" aria-checked={value === lang.code}
          onClick={() => onChange(lang.code)}>
          {lang.label}
        </button>
      ))}
    </div>
  )
}
