"use client"
import { useState } from "react"
import { Bot, Loader2, Zap, CheckCircle, BookOpen, Globe, Languages, Edit3 } from "lucide-react"
import { toast } from "sonner"
import { useRouter } from "next/navigation"

interface Niche { title: string; category: string; score: number; platforms: string[] }
interface Props { selectedNiche?: Niche | null }

const platforms = ["Gumroad", "Amazon KDP", "Hotmart", "General"]

export function AutopilotPanel({ selectedNiche }: Props) {
  const router = useRouter()
  const [niche, setNiche] = useState(selectedNiche?.title || "")
  const [platform, setPlatform] = useState("Gumroad")
  const [language, setLanguage] = useState("en")
  const [numChapters, setNumChapters] = useState(8)
  const [loading, setLoading] = useState(false)
  const [step, setStep] = useState<string | null>(null)
  const [result, setResult] = useState<any>(null)

  async function runAutopilot() {
    if (!niche.trim()) { toast.error("Enter a niche or topic"); return }
    setLoading(true)
    setResult(null)
    try {
      setStep("Generating book concept...")
      const res = await fetch("/api/autopilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ niche, platform, language, numChapters, createBook: true }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setResult(data)
      setStep("Done!")
      toast.success(`Book created: "${data.concept.title}" — ${data.chapters.length} chapters`)
      if (data.bookId) setTimeout(() => router.push(`/books/${data.bookId}`), 1500)
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Autopilot failed")
      setStep(null)
    } finally { setLoading(false) }
  }

  const platformColors: Record<string, string> = {
    "Gumroad": "bg-pink-500/10 border-pink-500/30 text-pink-300",
    "Amazon KDP": "bg-amber-500/10 border-amber-500/30 text-amber-300",
    "Hotmart": "bg-blue-500/10 border-blue-500/30 text-blue-300",
    "General": "bg-slate-600/30 border-slate-600 text-slate-300",
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2 mb-2">
        <div className="w-8 h-8 bg-amber-500/10 rounded-lg flex items-center justify-center">
          <Bot className="w-4 h-4 text-amber-400" />
        </div>
        <div>
          <h2 className="text-white font-bold">Autopilot Mode</h2>
          <p className="text-slate-500 text-xs">Research → Concept → Chapters → Book</p>
        </div>
      </div>

      <div>
        <label className="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-1.5 block">Niche / Topic</label>
        <input value={niche} onChange={e => setNiche(e.target.value)}
          placeholder="e.g. AI Tools for Small Business"
          className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 text-sm" />
      </div>

      <div>
        <label className="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-1.5 block">Target Platform</label>
        <div className="grid grid-cols-2 gap-2">
          {platforms.map(p => (
            <button key={p} onClick={() => setPlatform(p)}
              className={`border rounded-lg px-3 py-2 text-sm font-medium transition-all ${platform === p ? platformColors[p] : "border-slate-700 text-slate-500 hover:text-slate-300 bg-slate-800"}`}>
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* Platform-specific tips */}
      {platform === "Amazon KDP" && (
        <div className="bg-amber-900/20 border border-amber-800/30 rounded-lg p-3 text-xs text-amber-300">
          📚 KDP optimized: Kindle margins, SEO chapter titles, EPUB-ready structure
        </div>
      )}
      {platform === "Gumroad" && (
        <div className="bg-pink-900/20 border border-pink-800/30 rounded-lg p-3 text-xs text-pink-300">
          🛍️ Gumroad optimized: Strong hook, actionable content, PDF format
        </div>
      )}
      {platform === "Hotmart" && (
        <div className="bg-blue-900/20 border border-blue-800/30 rounded-lg p-3 text-xs text-blue-300">
          🌎 Hotmart: LATAM market, income-focused, Spanish/Portuguese friendly
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-1.5 block">Language</label>
          <select value={language} onChange={e => setLanguage(e.target.value)}
            className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-amber-500">
            <option value="en">English</option>
            <option value="es">Spanish</option>
          </select>
        </div>
        <div>
          <label className="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-1.5 block">Chapters</label>
          <input type="number" min={4} max={20} value={numChapters}
            onChange={e => setNumChapters(+e.target.value)}
            className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-amber-500" />
        </div>
      </div>

      <button onClick={runAutopilot} disabled={loading}
        className="w-full flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-900 font-bold py-3 rounded-xl transition-colors text-sm">
        {loading ? (
          <><Loader2 className="w-4 h-4 animate-spin" /> {step}</>
        ) : (
          <><Zap className="w-4 h-4" /> Launch Autopilot</>
        )}
      </button>

      {result && (
        <div className="bg-slate-800 border border-green-800/30 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <CheckCircle className="w-4 h-4 text-green-400" />
            <span className="text-green-400 font-semibold text-sm">Book Created!</span>
          </div>
          <p className="text-white font-bold text-lg leading-tight">{result.concept.title}</p>
          {result.concept.subtitle && <p className="text-slate-400 text-sm mt-1">{result.concept.subtitle}</p>}
          <div className="flex gap-3 mt-3 text-xs text-slate-500">
            <span className="flex items-center gap-1"><BookOpen className="w-3 h-3" /> {result.chapters.length} chapters</span>
            {result.concept.estimatedPrice && (
              <span className="flex items-center gap-1">💰 ~${result.concept.estimatedPrice}</span>
            )}
            <span className="flex items-center gap-1"><Globe className="w-3 h-3" /> {platform}</span>
          </div>
          {result.bookId ? (
            <div className="mt-4 space-y-2">
              <p className="text-amber-400 text-xs animate-pulse">Redirecting to editor...</p>
              <button onClick={() => router.push(`/books/${result.bookId}`)}
                className="w-full flex items-center justify-center gap-2 bg-green-500 hover:bg-green-400 text-slate-900 font-bold py-2 rounded-lg transition-colors text-sm">
                <Edit3 className="w-4 h-4" /> Open Editor Now
              </button>
            </div>
          ) : (
            <p className="text-slate-500 text-xs mt-3">Concept generated. No book created in DB.</p>
          )}
        </div>
      )}
    </div>
  )
}
