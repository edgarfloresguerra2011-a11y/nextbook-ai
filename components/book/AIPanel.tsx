'use client'
import { useState } from 'react'
import { toast } from 'sonner'
import { Sparkles, X, Wand2, BookOpen, Image as ImageIcon, Loader2, Copy, Check, RefreshCw } from 'lucide-react'

interface Chapter { id: string; title: string; content: string; order: number }
interface Book { id: string; title: string; genre: string; language: string; chapters: Chapter[] }

interface Props {
  book: Book
  activeChapter: Chapter | null
  onGenerated: (text: string) => void
  onChaptersCreated: () => void
  onClose: () => void
}

type Mode = 'chapter' | 'full_book' | 'outline' | 'image_prompt'

export function AIPanel({ book, activeChapter, onGenerated, onChaptersCreated, onClose }: Props) {
  const [mode, setMode] = useState<Mode>('chapter')
  const [prompt, setPrompt] = useState('')
  const [numChapters, setNumChapters] = useState(8)
  const [audience, setAudience] = useState('general readers')
  const [tone, setTone] = useState('professional and engaging')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState('')
  const [provider, setProvider] = useState('')
  const [copied, setCopied] = useState(false)

  async function generate() {
    if (!prompt.trim() && mode !== 'image_prompt') { toast.error('Enter a prompt'); return }
    setLoading(true)
    setResult('')
    try {
      if (mode === 'image_prompt') {
        const res = await fetch(`/api/images?prompt=${encodeURIComponent(prompt || activeChapter?.title || book.title)}`)
        const data = await res.json()
        if (data.url) {
          setResult(data.url)
          setProvider('free-web')
          toast.success('Image generated!')
        }
        return
      }

      const res = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: mode,
          bookId: book.id,
          chapterId: mode === 'chapter' ? activeChapter?.id : undefined,
          bookTitle: book.title,
          chapterTitle: activeChapter?.title,
          prompt,
          genre: book.genre,
          language: book.language,
          audience,
          tone,
          numChapters,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)

      setProvider(data.provider || '')

      if (mode === 'chapter') {
        onGenerated(data.text)
        setResult(data.text)
        toast.success(`Chapter generated via ${data.provider}`)
      } else if (mode === 'outline' || mode === 'full_book') {
        const chapList = data.chapters.map((c: any, i: number) => `${i + 1}. ${c.title}${c.summary ? ` — ${c.summary}` : ''}`).join('\n')
        setResult(chapList)
        onChaptersCreated()
        toast.success(`${data.chapters.length} chapters created via ${data.provider}`)
      }
    } catch (e: any) {
      toast.error(e.message || 'Generation failed')
    } finally {
      setLoading(false)
    }
  }

  function copyResult() {
    navigator.clipboard.writeText(result)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const modeConfig = {
    chapter: { label: 'Write Chapter', icon: Wand2, desc: 'Generate content for the active chapter' },
    full_book: { label: 'Full Book', icon: BookOpen, desc: 'Generate outline + all chapter placeholders' },
    outline: { label: 'Outline Only', icon: Sparkles, desc: 'Generate chapter structure without content' },
    image_prompt: { label: 'Generator', icon: ImageIcon, desc: 'Generate a professional illustration for this chapter' },
  }

  return (
    <aside className="w-80 bg-slate-900 border-l border-slate-700 flex flex-col overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-700">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-400" />
          <span className="text-white font-semibold text-sm">AI Assistant</span>
        </div>
        <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors"><X className="w-4 h-4" /></button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Mode selector */}
        <div>
          <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-2">Mode</p>
          <div className="grid grid-cols-2 gap-1.5">
            {(Object.keys(modeConfig) as Mode[]).map(m => {
              const { label, icon: Icon } = modeConfig[m]
              return (
                <button key={m} onClick={() => setMode(m)}
                  className={`flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors ${mode === m ? 'bg-amber-500 text-slate-900' : 'bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700'}`}>
                  <Icon className="w-3.5 h-3.5" />{label}
                </button>
              )
            })}
          </div>
          <p className="text-slate-500 text-xs mt-1.5">{modeConfig[mode].desc}</p>
        </div>

        {/* Active chapter info */}
        {(mode === 'chapter' || mode === 'image_prompt') && activeChapter && (
          <div className="bg-slate-800 rounded-lg px-3 py-2">
            <p className="text-slate-500 text-xs">Active chapter:</p>
            <p className="text-amber-300 text-sm font-medium truncate">{activeChapter.title}</p>
          </div>
        )}

        {/* Prompt */}
        <div>
          <label className="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-1.5 block">
            {mode === 'image_prompt' ? 'Illustration Concept' : 'Topic / Instructions'}
          </label>
          <textarea
            value={prompt}
            onChange={e => setPrompt(e.target.value)}
            rows={3}
            placeholder={
              mode === 'chapter' ? 'Describe what this chapter should cover...' :
              mode === 'full_book' ? 'Describe your book topic and goals...' :
              mode === 'outline' ? 'What should the book cover?' :
              'e.g. A realistic image of a person reading a book in a futuristic library...'
            }
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm placeholder-slate-600 focus:outline-none focus:border-amber-500 resize-none"
          />
        </div>

        {/* Options */}
        {mode === 'full_book' && (
          <div>
            <label className="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-1.5 block">Number of Chapters</label>
            <input type="number" min={3} max={30} value={numChapters} onChange={e => setNumChapters(+e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-amber-500" />
          </div>
        )}

        <div>
          <label className="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-1.5 block">Audience</label>
          <input value={audience} onChange={e => setAudience(e.target.value)}
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-amber-500" />
        </div>

        <div>
          <label className="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-1.5 block">Tone</label>
          <select value={tone} onChange={e => setTone(e.target.value)}
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-amber-500">
            {['professional and engaging', 'casual and friendly', 'academic and formal', 'motivational', 'humorous', 'simple and clear'].map(t => <option key={t}>{t}</option>)}
          </select>
        </div>

        {/* Generate button */}
        <button onClick={generate} disabled={loading}
          className="w-full flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-900 font-semibold py-2.5 rounded-lg transition-colors">
          {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Generating...</> : <><Sparkles className="w-4 h-4" /> Generate</>}
        </button>

        {/* Provider badge */}
        {provider && !loading && (
          <div className="flex items-center justify-center">
            <span className={`text-xs px-2 py-0.5 rounded-full ${provider === 'free-web' ? 'bg-amber-900/50 text-amber-400' : provider === 'ollama' ? 'bg-green-900/50 text-green-400' : provider === 'anthropic' ? 'bg-purple-900/50 text-purple-400' : 'bg-slate-700 text-slate-400'}`}>
              {provider === 'free-web' ? '⚡ Connected (Free Web AI)' : provider === 'ollama' ? '🟢 Local (Ollama)' : provider === 'anthropic' ? '🟣 Anthropic API' : '⚫ Offline mode'}
            </span>
          </div>
        )}

        {/* Result preview */}
        {result && (
          <div className="bg-slate-800 rounded-lg p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Result</span>
              <div className="flex gap-1.5">
                {mode !== 'image_prompt' && (
                  <button onClick={copyResult} className="text-slate-500 hover:text-white transition-colors">
                    {copied ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                )}
                <button onClick={generate} className="text-slate-500 hover:text-amber-400 transition-colors"><RefreshCw className="w-3.5 h-3.5" /></button>
              </div>
            </div>
            {mode === 'image_prompt' ? (
              <div className="rounded-lg overflow-hidden border border-slate-700">
                <img src={result} alt="AI Generated" className="w-full h-auto aspect-square object-cover" />
                <div className="p-2 bg-slate-900 flex justify-between items-center">
                  <span className="text-[10px] text-slate-500">Image via Pollinations</span>
                  <button onClick={() => window.open(result, '_blank')} className="text-amber-400 text-[10px] hover:underline">Download</button>
                </div>
              </div>
            ) : (
              <div className="text-slate-300 text-xs leading-relaxed max-h-48 overflow-y-auto whitespace-pre-wrap">
                {result.replace(/<[^>]+>/g, '').slice(0, 600)}{result.length > 600 ? '...' : ''}
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  )
}
