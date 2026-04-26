"use client"
import { useState } from "react"
import { Download, FileText, BookOpen, FileDown, ChevronDown, Loader2, Globe } from "lucide-react"
import { toast } from "sonner"

interface Props { bookId: string; platform?: string }

const formats = [
  { key: "pdf",  label: "PDF",  icon: FileText, desc: "Universal — Gumroad, Hotmart" },
  { key: "epub", label: "EPUB", icon: BookOpen,  desc: "Amazon KDP, Apple Books" },
  { key: "docx", label: "DOCX", icon: FileDown,  desc: "Editable Word document" },
]

export function ExportMenu({ bookId, platform = "General" }: Props) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState<string | null>(null)

  async function exportBook(format: string) {
    setLoading(format); setOpen(false)
    try {
      const res = await fetch(`/api/books/${bookId}/export?format=${format}`)
      if (!res.ok) { const e = await res.json(); throw new Error(e.error) }
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url; a.download = `book.${format}`; a.click()
      URL.revokeObjectURL(url)
      toast.success(`Exported as ${format.toUpperCase()} (${platform})`)
    } catch (e: unknown) {
      toast.error(`Export failed: ${e instanceof Error ? e.message : "Unknown"}`)
    } finally { setLoading(null) }
  }

  return (
    <div className="relative">
      <button onClick={() => setOpen(!open)}
        className="flex items-center gap-1.5 bg-slate-700 hover:bg-slate-600 text-white px-3 py-1.5 rounded-lg text-sm font-medium transition-colors">
        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
        Export <ChevronDown className="w-3.5 h-3.5" />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-full mt-1.5 w-56 bg-slate-800 border border-slate-700 rounded-xl shadow-xl z-50 overflow-hidden">
            <div className="px-3 py-2 border-b border-slate-700 flex items-center gap-1.5">
              <Globe className="w-3 h-3 text-amber-400" />
              <p className="text-slate-400 text-xs font-semibold">{platform} · Export As</p>
            </div>
            {formats.map(({ key, label, icon: Icon, desc }) => (
              <button key={key} onClick={() => exportBook(key)} disabled={!!loading}
                className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-slate-700 transition-colors disabled:opacity-50">
                <div className="w-8 h-8 bg-slate-700 rounded-lg flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4 text-amber-400" />
                </div>
                <div className="text-left">
                  <p className="text-white text-sm font-medium">{label}</p>
                  <p className="text-slate-500 text-xs">{desc}</p>
                </div>
                {loading === key && <Loader2 className="w-3.5 h-3.5 text-amber-400 animate-spin ml-auto" />}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
