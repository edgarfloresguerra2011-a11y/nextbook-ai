"use client"
import { useEffect, useRef, useState } from "react"
import { Code, Eye } from "lucide-react"

interface Props {
  code: string
  onChange: (code: string) => void
}

export function DiagramBlock({ code, onChange }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const [preview, setPreview] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    if (!preview || !ref.current) return
    setError("")
    async function render() {
      try {
        const mermaid = (await import("mermaid")).default
        mermaid.initialize({ startOnLoad: false, theme: "default", securityLevel: "loose" })
        const id = `mermaid-${Date.now()}`
        const { svg } = await mermaid.render(id, code)
        if (ref.current) ref.current.innerHTML = svg
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : "Diagram syntax error")
        if (ref.current) ref.current.innerHTML = ""
      }
    }
    render()
  }, [code, preview])

  return (
    <div className="border border-slate-200 rounded-xl overflow-hidden my-4 bg-white shadow-sm">
      <div className="flex items-center justify-between px-3 py-2 bg-slate-50 border-b border-slate-200">
        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Mermaid Diagram</span>
        <button onClick={() => setPreview(!preview)}
          className="flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800 bg-white border border-slate-200 px-2 py-1 rounded-lg transition-colors">
          {preview ? <><Code className="w-3 h-3" /> Edit</> : <><Eye className="w-3 h-3" /> Preview</>}
        </button>
      </div>
      {preview ? (
        <div className="p-4">
          {error ? (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3">
              <p className="text-red-600 text-sm font-mono">{error}</p>
            </div>
          ) : (
            <div ref={ref} className="flex justify-center" />
          )}
        </div>
      ) : (
        <textarea value={code} onChange={e => onChange(e.target.value)} rows={8}
          spellCheck={false}
          className="w-full p-4 font-mono text-sm text-slate-800 bg-white resize-none focus:outline-none border-none"
          placeholder="graph LR&#10;  A[Start] --> B[Process]&#10;  B --> C[End]" />
      )}
    </div>
  )
}
