"use client"
import { useState } from "react"
import { Type, AlignLeft, Maximize2 } from "lucide-react"
import { toast } from "sonner"

interface BookStyle {
  fontSize: number
  lineSpacing: number
  fontFamily: string
  platform: string
}

interface Props {
  bookId: string
  initial: BookStyle
  onChange: (s: BookStyle) => void
}

const FONTS = [
  { label: "Georgia (Classic)", value: "Georgia" },
  { label: "Times New Roman", value: "Times New Roman" },
  { label: "Garamond", value: "Garamond" },
  { label: "Palatino", value: "Palatino" },
  { label: "Helvetica (Modern)", value: "Helvetica" },
  { label: "Arial", value: "Arial" },
  { label: "Verdana", value: "Verdana" },
]

const PLATFORMS = ["General", "Amazon KDP", "Gumroad", "Hotmart"]

export function StylePanel({ bookId, initial, onChange }: Props) {
  const [style, setStyle] = useState<BookStyle>(initial)
  const [saving, setSaving] = useState(false)

  function update(key: keyof BookStyle, value: string | number) {
    const next = { ...style, [key]: value }
    setStyle(next)
    onChange(next)
  }

  async function save() {
    setSaving(true)
    await fetch(`/api/books/${bookId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ coverPrompt: JSON.stringify(style) }), // reuse field to store style
    })
    setSaving(false)
    toast.success("Style saved")
  }

  return (
    <div className="space-y-5">
      <h2 className="text-white font-bold flex items-center gap-2">
        <Type className="w-4 h-4 text-amber-400" /> Typography & Style
      </h2>

      <div>
        <label className="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-1.5 block">Font Family</label>
        <select value={style.fontFamily} onChange={e => update("fontFamily", e.target.value)}
          className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-amber-500">
          {FONTS.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}
        </select>
        <p className="mt-2 text-sm px-3 py-2 bg-slate-800 rounded-lg border border-slate-700"
          style={{ fontFamily: style.fontFamily, color: "white" }}>
          The quick brown fox jumps over the lazy dog
        </p>
      </div>

      <div>
        <label className="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-1.5 block">
          Font Size: {style.fontSize}pt
        </label>
        <input type="range" min={9} max={14} step={0.5} value={style.fontSize}
          onChange={e => update("fontSize", +e.target.value)}
          className="w-full accent-amber-500" />
        <div className="flex justify-between text-xs text-slate-500 mt-1"><span>9pt</span><span>14pt</span></div>
      </div>

      <div>
        <label className="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-1.5 block">
          Line Spacing: {style.lineSpacing}x
        </label>
        <input type="range" min={1.2} max={2.0} step={0.1} value={style.lineSpacing}
          onChange={e => update("lineSpacing", +e.target.value)}
          className="w-full accent-amber-500" />
        <div className="flex justify-between text-xs text-slate-500 mt-1"><span>Tight</span><span>Spacious</span></div>
      </div>

      <div>
        <label className="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-1.5 block">Export Platform</label>
        <select value={style.platform} onChange={e => update("platform", e.target.value)}
          className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-amber-500">
          {PLATFORMS.map(p => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
        {style.platform === "Amazon KDP" && <p className="text-amber-400 text-xs mt-1.5">📏 KDP margins: 5.5" x 8.5", print-ready</p>}
        {style.platform === "Gumroad" && <p className="text-pink-400 text-xs mt-1.5">📄 Gumroad: A4, PDF optimized</p>}
        {style.platform === "Hotmart" && <p className="text-blue-400 text-xs mt-1.5">🌎 Hotmart: A4, LATAM formatting</p>}
      </div>

      <button onClick={save} disabled={saving}
        className="w-full bg-slate-700 hover:bg-slate-600 text-white font-medium py-2 rounded-lg transition-colors text-sm">
        {saving ? "Saving..." : "Save Style Settings"}
      </button>
    </div>
  )
}
