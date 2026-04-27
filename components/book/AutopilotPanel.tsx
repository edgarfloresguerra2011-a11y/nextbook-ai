import { useState, useEffect } from "react"
import { Bot, Loader2, Zap, CheckCircle, BookOpen, Globe, Languages, Edit3, Crown } from "lucide-react"
import { toast } from "sonner"
import { useRouter } from "next/navigation"

interface Niche { title: string; category: string; score: number; platforms: string[] }
interface Props { selectedNiche?: Niche | null }

const platforms = ["Gumroad", "Amazon KDP", "Hotmart", "General"]

export function AutopilotPanel({ selectedNiche }: Props) {
  const router = useRouter()
  const [sourceType, setSourceType] = useState<"niche" | "youtube">("niche")
  const [niche, setNiche] = useState(selectedNiche?.title || "")
  const [youtubeUrls, setYoutubeUrls] = useState("")
  const [platform, setPlatform] = useState("Gumroad")
  const [language, setLanguage] = useState("en")
  const [numChapters, setNumChapters] = useState(8)
  const [loading, setLoading] = useState(false)
  const [step, setStep] = useState<string | null>(null)
  const [progress, setProgress] = useState(0)
  const [result, setResult] = useState<any>(null)
  const [godMode, setGodMode] = useState(false)

  useEffect(() => {
    let interval: NodeJS.Timeout
    if (loading) {
      setProgress(0)
      interval = setInterval(() => {
        setProgress(p => {
          if (p >= 95) return p
          const inc = godMode ? (Math.random() * 0.5) : (Math.random() * 2)
          return Math.min(95, p + inc)
        })
      }, 500)
    } else {
      setProgress(0)
    }
    return () => clearInterval(interval)
  }, [loading, godMode])

  useEffect(() => {
    if (godMode) setNumChapters(30)
    else if (numChapters === 30) setNumChapters(8)
  }, [godMode])

  async function runAutopilot() {
    if (sourceType === "niche" && !niche.trim()) { toast.error("Enter a niche or topic"); return }
    if (sourceType === "youtube" && !youtubeUrls.trim()) { toast.error("Enter at least one YouTube URL"); return }
    setLoading(true)
    setResult(null)
    try {
      setStep(godMode ? "God Mode: Architecting 30+ pages..." : (sourceType === "youtube" ? "Extracting transcripts & finding pain points..." : "Generating book concept..."))
      const res = await fetch("/api/autopilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ niche, sourceType, youtubeUrls, platform, language, numChapters, createBook: true }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setProgress(100)
      setResult(data)
      setStep("Done!")
      toast.success(`Book created: "${data.concept.title}" — ${data.chapters.length} chapters`)
      if (data.bookId) setTimeout(() => router.push(`/books/${data.bookId}`), 1500)
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Autopilot failed")
      setStep(null)
    } finally { 
      if (!result) setLoading(false)
    }
  }

  const platformColors: Record<string, string> = {
    "Gumroad": "bg-pink-500/10 border-pink-500/30 text-pink-300",
    "Amazon KDP": "bg-amber-500/10 border-amber-500/30 text-amber-300",
    "Hotmart": "bg-blue-500/10 border-blue-500/30 text-blue-300",
    "General": "bg-slate-600/30 border-slate-600 text-slate-300",
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-amber-500/10 rounded-lg flex items-center justify-center">
            <Bot className="w-4 h-4 text-amber-400" />
          </div>
          <div>
            <h2 className="text-white font-bold">Autopilot Mode</h2>
            <p className="text-slate-500 text-xs">Research → Concept → Chapters → Book</p>
          </div>
        </div>
        <button
          onClick={() => setGodMode(!godMode)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${
            godMode 
              ? "bg-purple-500/20 border-purple-500/50 text-purple-300 shadow-[0_0_10px_rgba(168,85,247,0.4)]" 
              : "bg-slate-800 border-slate-700 text-slate-400 hover:text-white"
          }`}
          title="Generate a massive 30+ page book"
        >
          <Crown className={`w-3.5 h-3.5 ${godMode ? "text-purple-400" : ""}`} />
          GOD MODE
        </button>
      </div>

      {/* Source Toggle */}
      <div className="flex bg-slate-800 p-1 rounded-lg border border-slate-700">
        <button onClick={() => setSourceType("niche")} className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-all ${sourceType === "niche" ? "bg-slate-700 text-white shadow-sm" : "text-slate-400 hover:text-slate-300"}`}>Topic / Niche</button>
        <button onClick={() => setSourceType("youtube")} className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-all ${sourceType === "youtube" ? "bg-red-500/20 text-red-400 shadow-sm" : "text-slate-400 hover:text-slate-300"}`}>YouTube Video(s)</button>
      </div>

      {sourceType === "niche" ? (
        <div>
          <label className="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-1.5 block">Niche / Topic</label>
          <input value={niche} onChange={e => setNiche(e.target.value)}
            placeholder="e.g. AI Tools for Small Business"
            className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 text-sm" />
        </div>
      ) : (
        <div>
          <label className="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-1.5 flex items-center justify-between">
            <span>YouTube URLs</span>
            <span className="text-[10px] text-red-400 normal-case bg-red-400/10 px-2 rounded-full py-0.5">Extract & Curate</span>
          </label>
          <textarea value={youtubeUrls} onChange={e => setYoutubeUrls(e.target.value)}
            placeholder="Paste up to 3 YouTube video URLs here (one per line)...&#10;e.g. https://youtube.com/watch?v=..."
            rows={3}
            className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-red-500 text-sm resize-none" />
        </div>
      )}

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
          <input type="number" min={4} max={30} value={numChapters} disabled={godMode}
            onChange={e => setNumChapters(+e.target.value)}
            className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-amber-500 disabled:opacity-50" />
        </div>
      </div>

      <div className="space-y-2">
        <button onClick={runAutopilot} disabled={loading}
          className={`w-full flex items-center justify-center gap-2 font-bold py-3 rounded-xl transition-all text-sm ${
            godMode
              ? "bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-lg disabled:from-purple-800 disabled:to-indigo-800"
              : "bg-amber-500 hover:bg-amber-400 text-slate-900 disabled:bg-slate-700 disabled:text-slate-500"
          }`}>
          {loading ? (
            <><Loader2 className="w-4 h-4 animate-spin" /> {step}</>
          ) : (
            <><Zap className="w-4 h-4" /> {godMode ? "Launch God Mode (30+ Pages)" : "Launch Autopilot"}</>
          )}
        </button>

        {loading && (
          <div className="w-full bg-slate-700 rounded-full h-1.5 mt-2 overflow-hidden">
            <div 
              className={`h-full transition-all duration-500 ease-out ${godMode ? 'bg-purple-500' : 'bg-amber-500'}`} 
              style={{ width: `${progress}%` }}
            />
          </div>
        )}
      </div>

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
