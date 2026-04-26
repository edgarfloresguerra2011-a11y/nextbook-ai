"use client"
import { useState, useEffect } from "react"
import { TrendingUp, Loader2, RefreshCw, Zap, Target, BarChart2, Globe } from "lucide-react"
import { toast } from "sonner"

interface Niche {
  title: string; category: string; demand: number
  competition: number; score: number; platforms: string[]
}

interface Props {
  onSelectNiche: (niche: Niche) => void
}

export function MarketPanel({ onSelectNiche }: Props) {
  const [niches, setNiches] = useState<Niche[]>([])
  const [loading, setLoading] = useState(false)
  const [sources, setSources] = useState({ google: 0, reddit: 0 })
  const [filter, setFilter] = useState("All")

  const categories = ["All", "Business", "Health", "Tech", "Finance", "Self-Help", "Lifestyle"]

  async function fetchMarket() {
    setLoading(true)
    try {
      const res = await fetch("/api/market")
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setNiches(data.niches)
      setSources(data.sources)
      toast.success(`Market data refreshed — ${data.niches.length} niches found`)
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Market fetch failed")
    } finally { setLoading(false) }
  }

  useEffect(() => { fetchMarket() }, [])

  const filtered = filter === "All" ? niches : niches.filter(n => n.category === filter)

  const scoreColor = (s: number) =>
    s >= 85 ? "text-green-400 bg-green-900/30" :
    s >= 70 ? "text-amber-400 bg-amber-900/30" :
    "text-slate-400 bg-slate-700/30"

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-white font-bold text-lg flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-amber-400" /> Market Research
          </h2>
          <p className="text-slate-500 text-xs mt-0.5">
            Live data: {sources.google} Google Trends + {sources.reddit} Reddit posts
          </p>
        </div>
        <button onClick={fetchMarket} disabled={loading}
          className="p-2 text-slate-400 hover:text-white bg-slate-700 rounded-lg transition-colors disabled:opacity-50">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
        </button>
      </div>

      {/* Category filter */}
      <div className="flex gap-1.5 flex-wrap mb-4">
        {categories.map(c => (
          <button key={c} onClick={() => setFilter(c)}
            className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors
              ${filter === c ? "bg-amber-500 text-slate-900" : "bg-slate-700 text-slate-400 hover:text-white"}`}>
            {c}
          </button>
        ))}
      </div>

      {/* Niches list */}
      <div className="flex-1 overflow-y-auto space-y-2">
        {loading && !niches.length ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <Loader2 className="w-8 h-8 text-amber-500 animate-spin mx-auto mb-2" />
              <p className="text-slate-400 text-sm">Scanning Google Trends & Reddit...</p>
            </div>
          </div>
        ) : filtered.map((niche, i) => (
          <div key={i} className="bg-slate-800 border border-slate-700 rounded-xl p-4 hover:border-amber-500/40 transition-all group">
            <div className="flex items-start justify-between mb-2">
              <div className="flex-1 mr-2">
                <p className="text-white font-medium text-sm leading-tight">{niche.title}</p>
                <span className="text-xs text-slate-500 mt-0.5 inline-block">{niche.category}</span>
              </div>
              <span className={`text-lg font-bold px-2 py-0.5 rounded-lg shrink-0 ${scoreColor(niche.score)}`}>
                {niche.score}
              </span>
            </div>

            {/* Metrics bars */}
            <div className="space-y-1.5 mb-3">
              <div className="flex items-center gap-2">
                <span className="text-slate-500 text-xs w-20 shrink-0">Demand</span>
                <div className="flex-1 bg-slate-700 rounded-full h-1.5">
                  <div className="bg-green-500 h-1.5 rounded-full" style={{ width: `${niche.demand}%` }} />
                </div>
                <span className="text-slate-400 text-xs w-6">{niche.demand}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-slate-500 text-xs w-20 shrink-0">Competition</span>
                <div className="flex-1 bg-slate-700 rounded-full h-1.5">
                  <div className="bg-red-500 h-1.5 rounded-full" style={{ width: `${niche.competition}%` }} />
                </div>
                <span className="text-slate-400 text-xs w-6">{niche.competition}</span>
              </div>
            </div>

            {/* Platforms */}
            <div className="flex items-center justify-between">
              <div className="flex gap-1">
                {niche.platforms.map(p => (
                  <span key={p} className="text-xs bg-slate-700 text-slate-300 px-2 py-0.5 rounded-full">{p}</span>
                ))}
              </div>
              <button onClick={() => onSelectNiche(niche)}
                className="opacity-0 group-hover:opacity-100 flex items-center gap-1 bg-amber-500 hover:bg-amber-400 text-slate-900 text-xs font-semibold px-2.5 py-1 rounded-lg transition-all">
                <Zap className="w-3 h-3" /> Use
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
