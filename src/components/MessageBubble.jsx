export default function MessageBubble({ role, text }) {
  return (
    <div className={`msg ${role}`}>
      {role === 'assistant' && <div className="avatar">P</div>}
      <div className="bubble">{text}</div>
    </div>
  )
}
