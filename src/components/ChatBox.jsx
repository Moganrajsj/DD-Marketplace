import { useMemo, useState } from 'react'
import { MessageSquare, Send, Star } from 'lucide-react'

const ChatBox = ({ thread, messages = [], onSend, sending, currentUserId, onQuickReply }) => {
  const [draft, setDraft] = useState('')

  const sorted = useMemo(
    () =>
      [...messages].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()),
    [messages],
  )

  const handleSend = () => {
    const text = draft.trim()
    if (!text || sending) return
    onSend?.({ message_type: 'text', content: text })
    setDraft('')
  }

  return (
    <div className="flex h-full flex-col rounded-2xl border border-slate-100 bg-white p-4 shadow-sm shadow-slate-100">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-slate-900">{thread?.name}</p>
          <p className="text-xs text-slate-500">{thread?.title}</p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700">
          <MessageSquare className="h-3.5 w-3.5" />
          {thread?.status || 'Open'}
        </span>
      </div>

      <div className="mt-3 flex-1 space-y-3 overflow-auto rounded-xl bg-slate-50 p-3">
        {sorted.length === 0 && <div className="text-sm text-slate-500">Start the conversation.</div>}
        {sorted.map((msg) => {
          const mine = msg.sender_id === currentUserId
          const msgType = (msg.message_type || '').toLowerCase()
          const bubbleBase = mine ? 'ml-auto bg-brand-500 text-white' : 'bg-white text-slate-800 shadow-sm shadow-slate-100'
          return (
            <div key={msg.id} className={`max-w-[90%] rounded-xl px-3 py-2 text-sm ${bubbleBase}`}>
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold">{mine ? 'You' : msg.sender_name || 'User'}</p>
                <span className="text-[11px] text-slate-200">{new Date(msg.created_at).toLocaleString()}</span>
              </div>
              {msgType === 'quote' ? (
                <div className="mt-2 space-y-1 rounded-lg border border-amber-100 bg-amber-50 px-3 py-2 text-amber-800">
                  <div className="flex items-center gap-2">
                    <Star className="h-4 w-4" />
                    <p className="text-xs font-semibold">Quote</p>
                  </div>
                  {Object.entries(msg.content || {}).map(([k, v]) => (
                    <p key={k} className="text-xs">
                      {k}: {String(v)}
                    </p>
                  ))}
                </div>
              ) : msgType === 'system' ? (
                <p className="mt-1 text-xs opacity-80">{typeof msg.content === 'string' ? msg.content : JSON.stringify(msg.content)}</p>
              ) : (
                <p className="mt-1 leading-relaxed">{typeof msg.content === 'string' ? msg.content : JSON.stringify(msg.content)}</p>
              )}
            </div>
          )
        })}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700">
        <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-1">🤝 Friendly quick replies</span>
        {['Thanks for the update!', 'Can you share docs?', 'Looks good, proceed.'].map((txt) => (
          <button
            key={txt}
            type="button"
            onClick={() => {
              setDraft(txt)
              onQuickReply?.(txt)
            }}
            className="rounded-full border border-slate-200 bg-white px-2 py-1"
          >
            {txt}
          </button>
        ))}
      </div>

      <div className="mt-2 flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2">
        <input
          placeholder="Type a friendly message…"
          className="w-full border-none bg-transparent text-sm text-slate-700 outline-none"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              handleSend()
            }
          }}
          disabled={sending}
        />
        <button
          type="button"
          onClick={handleSend}
          className={`rounded-full bg-brand-500 p-2 text-white ${sending ? 'opacity-60' : ''}`}
          disabled={sending}
        >
          <Send className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}

export default ChatBox

