const Svg = ({ children, ...props }) => (
  <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor"
    strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
    {children}
  </svg>
)

export const MicIcon = () => (
  <Svg><path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z" /><path d="M19 11a7 7 0 0 1-14 0M12 18v3" /></Svg>
)
export const StopIcon = () => (
  <Svg><rect x="6" y="6" width="12" height="12" rx="2" /></Svg>
)
export const SendIcon = () => (
  <Svg><path d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7z" /></Svg>
)
export const VolumeOnIcon = () => (
  <Svg><path d="M11 5 6 9H2v6h4l5 4z" /><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14" /></Svg>
)
export const VolumeOffIcon = () => (
  <Svg><path d="M11 5 6 9H2v6h4l5 4z" /><path d="m22 9-6 6M16 9l6 6" /></Svg>
)
export const ClearIcon = () => (
  <Svg><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M10 11v6M14 11v6" /></Svg>
)
export const LogoMark = () => (
  <svg viewBox="0 0 32 32" width="34" height="34" aria-hidden="true">
    <circle cx="16" cy="16" r="16" fill="#fef2f2" stroke="#fecaca" strokeWidth="1" />
    <g stroke="#dc2626" strokeWidth="2.6" strokeLinecap="round">
      <path d="M9 14v4M13 10v12M17 7v18M21 11v10M25 14v4" transform="translate(-1 0)" />
    </g>
  </svg>
)
