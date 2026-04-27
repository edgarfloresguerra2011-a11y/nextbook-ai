"use client"
import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import {
  BookOpen, Plus, Trash2, Edit3, Download, FileText,
  Clock, BarChart2, TrendingUp, Bot, Zap, Search
} from "lucide-react"
import { MarketPanel } from "@/components/book/MarketPanel"
import { AutopilotPanel } from "@/components/book/AutopilotPanel"
import { formatDate, readingTime } from "@/lib/utils"

type Tab = "library" | "market" | "autopilot" | "tools"

interface Book {
  id: string; title: string; author: string; genre: string; status: string
  wordCount: number; updatedAt: string; chapters: { id: string }[]
}

interface Niche {
  title: string; category: string; score: number; platforms: string[]
  demand: number; competition: number
}

const STATUS_COLORS: Record<string, string> = {
  draft:     "bg-slate-100 text-slate-600",
  writing:   "bg-blue-100 text-blue-700",
  completed: "bg-green-100 text-green-700",
  published: "bg-amber-100 text-amber-700",
}

export default function HomePage() {
  const router = useRouter()
  const [tab, setTab] = useState<Tab>("library")
  const [books, setBooks] = useState<Book[]>([])
  const [loading, setLoading] = useState(true)
  const [showNew, setShowNew] = useState(false)
  const [creating, setCreating] = useState(false)
  const [search, setSearch] = useState("")
  const [selectedNiche, setSelectedNiche] = useState<Niche | null>(null)
  const [form, setForm] = useState({ title: "", author: "Author", genre: "Non-Fiction", description: "", language: "en" })

  useEffect(() => { fetchBooks() }, [])

  async function fetchBooks() {
    const res = await fetch("/api/books")
    setBooks(await res.json())
    setLoading(false)
  }

  async function createBook() {
    if (!form.title.trim()) { toast.error("Title required"); return }
    setCreating(true)
    const res = await fetch("/api/books", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    })
    const book = await res.json()
    setCreating(false)
    if (res.ok) { toast.success("Book created!"); router.push(`/books/${book.id}`) }
    else toast.error(book.error)
  }

  async function deleteBook(id: string, title: string) {
    if (!confirm(`Delete "${title}"?`)) return
    await fetch(`/api/books/${id}`, { method: "DELETE" })
    toast.success("Deleted")
    fetchBooks()
  }

  function handleNicheSelect(niche: Niche) {
    setSelectedNiche(niche)
    setTab("autopilot")
    toast.info(`Niche selected: ${niche.title}`)
  }

  const filtered = books.filter(b =>
    !search || b.title.toLowerCase().includes(search.toLowerCase()) || b.author.toLowerCase().includes(search.toLowerCase())
  )

  const tabs: { id: Tab; label: string; icon: any }[] = [
    { id: "library",   label: "My Library",  icon: BookOpen },
    { id: "market",    label: "Market",       icon: TrendingUp },
    { id: "autopilot", label: "Autopilot",    icon: Bot },
    { id: "tools",     label: "Pro Tools",    icon: Zap },
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Header */}
      <header className="border-b border-slate-700 bg-slate-900/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-amber-500 rounded-lg flex items-center justify-center">
              <BookOpen className="w-5 h-5 text-slate-900" />
            </div>
            <div>
              <h1 className="text-white font-bold text-lg leading-none">EbookFlow AI Pro</h1>
              <p className="text-slate-400 text-xs">Professional Ebook Studio</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {/* Tabs */}
            <div className="flex bg-slate-800 rounded-xl p-1 border border-slate-700">
              {tabs.map(({ id, label, icon: Icon }) => (
                <button key={id} onClick={() => setTab(id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors
                    ${tab === id ? "bg-amber-500 text-slate-900" : "text-slate-400 hover:text-white"}`}>
                  <Icon className="w-3.5 h-3.5" />{label}
                </button>
              ))}
            </div>
            <button onClick={() => setShowNew(true)}
              className="flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-slate-900 font-semibold px-4 py-2 rounded-lg transition-colors text-sm">
              <Plus className="w-4 h-4" /> New Book
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Stats */}
        <div className="grid grid-cols-4 gap-4 mb-8">
          {[
            { label: "Books", value: books.length, icon: BookOpen, color: "text-amber-400" },
            { label: "Words", value: books.reduce((s, b) => s + b.wordCount, 0).toLocaleString(), icon: FileText, color: "text-blue-400" },
            { label: "Published", value: books.filter(b => b.status === "published").length, icon: BarChart2, color: "text-green-400" },
            { label: "Reading Time", value: readingTime(books.reduce((s, b) => s + b.wordCount, 0)), icon: Clock, color: "text-purple-400" },
          ].map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="bg-slate-800 border border-slate-700 rounded-xl p-4 flex items-center gap-3">
              <Icon className={`w-5 h-5 shrink-0 ${color}`} />
              <div>
                <p className="text-xl font-bold text-white">{value}</p>
                <p className="text-slate-500 text-xs">{label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* LIBRARY TAB */}
        {tab === "library" && (
          <div>
            {/* Search */}
            <div className="relative mb-5">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input value={search} onChange={e => setSearch(e.target.value)}
                placeholder="Search books..."
                className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-10 pr-4 py-2.5 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-amber-500" />
            </div>

            {loading ? (
              <div className="text-center text-slate-400 py-16">Loading library...</div>
            ) : filtered.length === 0 ? (
              <div className="text-center py-20">
                <BookOpen className="w-16 h-16 text-slate-700 mx-auto mb-4" />
                <h2 className="text-slate-300 font-semibold text-xl mb-2">
                  {search ? "No books match your search" : "No books yet"}
                </h2>
                <p className="text-slate-500 mb-6">
                  {search ? "Try a different search term" : "Use Autopilot to generate your first book, or create manually"}
                </p>
                {!search && (
                  <div className="flex gap-3 justify-center">
                    <button onClick={() => setTab("autopilot")}
                      className="flex items-center gap-2 bg-amber-500 text-slate-900 font-semibold px-5 py-2.5 rounded-lg hover:bg-amber-400 transition-colors text-sm">
                      <Zap className="w-4 h-4" /> Try Autopilot
                    </button>
                    <button onClick={() => setShowNew(true)}
                      className="flex items-center gap-2 bg-slate-700 text-white px-5 py-2.5 rounded-lg hover:bg-slate-600 transition-colors text-sm">
                      <Plus className="w-4 h-4" /> Create Manually
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {filtered.map(book => (
                  <div key={book.id} className="bg-slate-800 border border-slate-700 rounded-xl overflow-hidden hover:border-amber-500/50 transition-all group">
                    <div className="h-1.5 bg-gradient-to-r from-amber-500 to-amber-300" />
                    <div className="p-4">
                      <div className="flex items-start justify-between mb-2">
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${STATUS_COLORS[book.status] || STATUS_COLORS.draft}`}>{book.status}</span>
                        <span className="text-xs text-slate-600">{book.genre}</span>
                      </div>
                      <h3 className="text-white font-bold leading-tight mb-1 line-clamp-2 group-hover:text-amber-300 transition-colors text-sm">{book.title}</h3>
                      <p className="text-slate-500 text-xs mb-3">by {book.author}</p>
                      <div className="flex items-center gap-3 text-xs text-slate-600 mb-4">
                        <span>{book.chapters.length} ch.</span>
                        <span>{book.wordCount.toLocaleString()} w</span>
                        <span>{readingTime(book.wordCount)}</span>
                      </div>
                      <div className="flex gap-1.5">
                        <Link href={`/books/${book.id}`} className="flex-1 flex items-center justify-center gap-1 bg-slate-700 hover:bg-amber-500 hover:text-slate-900 text-white text-xs font-medium py-1.5 rounded-lg transition-colors">
                          <Edit3 className="w-3 h-3" /> Edit
                        </Link>
                        <a href={`/api/books/${book.id}/export?format=pdf`}
                          className="flex items-center justify-center bg-slate-700 hover:bg-slate-600 text-slate-300 px-2.5 py-1.5 rounded-lg transition-colors" title="PDF">
                          <Download className="w-3 h-3" />
                        </a>
                        <button onClick={() => deleteBook(book.id, book.title)}
                          className="flex items-center justify-center bg-slate-700 hover:bg-red-500/20 text-slate-500 hover:text-red-400 px-2.5 py-1.5 rounded-lg transition-colors">
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    <div className="px-4 pb-2.5 text-xs text-slate-700">{formatDate(book.updatedAt)}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* MARKET TAB */}
        {tab === "market" && (
          <MarketPanel onSelectNiche={handleNicheSelect} />
        )}

        {/* AUTOPILOT TAB */}
        {tab === "autopilot" && (
          <div className="max-w-xl mx-auto">
            <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6">
              <AutopilotPanel selectedNiche={selectedNiche} />
            </div>
          </div>
        )}

        {/* TOOLS HUB TAB */}
        {tab === "tools" && (
          <div>
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-white mb-2">Creator Hub</h2>
              <p className="text-slate-400">Professional tools to expand your digital empire.</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Tool 1: YouTube Transcriber */}
              <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6 hover:border-amber-500/50 transition-colors group cursor-pointer">
                <div className="w-12 h-12 bg-rose-500/10 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <FileText className="w-6 h-6 text-rose-500" />
                </div>
                <h3 className="text-white font-bold text-lg mb-2">YouTube Transcriber</h3>
                <p className="text-slate-400 text-sm mb-4">Paste a YouTube URL to automatically transcribe and convert video content into perfectly formatted book chapters.</p>
                <div className="inline-flex items-center gap-1.5 text-rose-400 text-sm font-semibold">
                  Open Tool &rarr;
                </div>
              </div>

              {/* Tool 2: Audiobooks */}
              <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6 hover:border-amber-500/50 transition-colors group cursor-pointer">
                <div className="w-12 h-12 bg-purple-500/10 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <Bot className="w-6 h-6 text-purple-400" />
                </div>
                <h3 className="text-white font-bold text-lg mb-2">Audiobook Studio</h3>
                <p className="text-slate-400 text-sm mb-4">Convert your written ebooks into high-quality, human-sounding audiobooks ready for Audible, Spotify, or YouTube.</p>
                <div className="inline-flex items-center gap-1.5 text-purple-400 text-sm font-semibold">
                  Open Tool &rarr;
                </div>
              </div>

              {/* Tool 3: KDP Publisher (Coloring Books) */}
              <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6 hover:border-amber-500/50 transition-colors group cursor-pointer">
                <div className="w-12 h-12 bg-emerald-500/10 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <BookOpen className="w-6 h-6 text-emerald-400" />
                </div>
                <h3 className="text-white font-bold text-lg mb-2">KDP Coloring Books</h3>
                <p className="text-slate-400 text-sm mb-4">Generate 100% unique, commercial-grade coloring books and activity books optimized for Amazon KDP.</p>
                <div className="inline-flex items-center gap-1.5 text-emerald-400 text-sm font-semibold">
                  Open Tool &rarr;
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* New Book Modal */}
      {showNew && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-800 border border-slate-700 rounded-2xl w-full max-w-md p-6">
            <h2 className="text-white font-bold text-xl mb-5">Create New Book</h2>
            <div className="space-y-4">
              <div>
                <label className="text-slate-300 text-sm font-medium mb-1.5 block">Title *</label>
                <input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                  placeholder="The Ultimate Guide to..."
                  className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-300 text-sm font-medium mb-1.5 block">Author</label>
                  <input value={form.author} onChange={e => setForm(f => ({ ...f, author: e.target.value }))}
                    className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2.5 text-white focus:outline-none focus:border-amber-500 text-sm" />
                </div>
                <div>
                  <label className="text-slate-300 text-sm font-medium mb-1.5 block">Genre</label>
                  <select value={form.genre} onChange={e => setForm(f => ({ ...f, genre: e.target.value }))}
                    className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2.5 text-white focus:outline-none focus:border-amber-500 text-sm">
                    {["Non-Fiction","Business","Self-Help","How-To","Health","Finance","Technology","Lifestyle","Fiction"].map(g => <option key={g}>{g}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="text-slate-300 text-sm font-medium mb-1.5 block">Language</label>
                <select value={form.language} onChange={e => setForm(f => ({ ...f, language: e.target.value }))}
                  className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2.5 text-white focus:outline-none focus:border-amber-500 text-sm">
                  <option value="en">English</option>
                  <option value="es">Spanish</option>
                </select>
              </div>
            </div>
            <div className="flex gap-3 mt-5">
              <button onClick={() => setShowNew(false)} className="flex-1 bg-slate-700 text-slate-300 py-2.5 rounded-lg hover:bg-slate-600 text-sm">Cancel</button>
              <button onClick={createBook} disabled={creating}
                className="flex-1 bg-amber-500 text-slate-900 font-semibold py-2.5 rounded-lg hover:bg-amber-400 disabled:opacity-50 text-sm">
                {creating ? "Creating..." : "Create Book"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
