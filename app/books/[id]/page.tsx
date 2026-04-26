'use client'
import { useEffect, useState, useCallback } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { toast } from 'sonner'
import Link from 'next/link'
import {
  ArrowLeft, Plus, Trash2, Sparkles,
  BookOpen, FileText, Loader2, Settings
} from 'lucide-react'
import { TipTapEditor } from '@/components/editor/TipTapEditor'
import { ExportMenu } from '@/components/book/ExportMenu'
import { AIPanel } from '@/components/book/AIPanel'
import { wordCount, readingTime } from '@/lib/utils'

interface Chapter {
  id: string; title: string; content: string; order: number; wordCount: number
}
interface Book {
  id: string; title: string; author: string; genre: string; status: string
  description: string; language: string; wordCount: number; updatedAt: string
  chapters: Chapter[]
}

export default function BookEditorPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [book, setBook] = useState<Book | null>(null)
  const [activeChapter, setActiveChapter] = useState<Chapter | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [aiOpen, setAiOpen] = useState(false)
  const [editingTitle, setEditingTitle] = useState(false)
  const [newChapterTitle, setNewChapterTitle] = useState('')
  const [addingChapter, setAddingChapter] = useState(false)
  const [autoSaveTimer, setAutoSaveTimer] = useState<ReturnType<typeof setTimeout> | null>(null)

  const fetchBook = useCallback(async () => {
    const res = await fetch(`/api/books/${id}`)
    if (!res.ok) { router.push('/'); return }
    const data = await res.json()
    setBook(data)
    setActiveChapter(prev => prev ? data.chapters.find((c: Chapter) => c.id === prev.id) || data.chapters[0] : data.chapters[0])
    setLoading(false)
  }, [id, router])

  useEffect(() => { fetchBook() }, [fetchBook])

  const saveChapter = useCallback(async (content: string) => {
    if (!activeChapter || !book) return
    setSaving(true)
    await fetch(`/api/books/${book.id}/chapters`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chapterId: activeChapter.id, content }),
    })
    setSaving(false)
    const updated = book.chapters.map(c =>
      c.id === activeChapter.id ? { ...c, content, wordCount: wordCount(content) } : c
    )
    const total = updated.reduce((s, c) => s + c.wordCount, 0)
    setBook(b => b ? { ...b, chapters: updated, wordCount: total } : b)
  }, [activeChapter, book])

  function handleContentChange(content: string) {
    if (autoSaveTimer) clearTimeout(autoSaveTimer)
    const t = setTimeout(() => saveChapter(content), 1500)
    setAutoSaveTimer(t)
  }

  async function addChapter() {
    if (!book) return
    setAddingChapter(true)
    const res = await fetch(`/api/books/${book.id}/chapters`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: newChapterTitle || `Chapter ${book.chapters.length + 1}` }),
    })
    const chapter = await res.json()
    setBook(b => b ? { ...b, chapters: [...b.chapters, chapter] } : b)
    setActiveChapter(chapter)
    setNewChapterTitle('')
    setAddingChapter(false)
    toast.success('Chapter added')
  }

  async function deleteChapter(chapterId: string) {
    if (!book || book.chapters.length <= 1) { toast.error('Cannot delete the only chapter'); return }
    if (!confirm('Delete this chapter?')) return
    await fetch(`/api/books/${book.id}/chapters`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chapterId }),
    })
    const updated = book.chapters.filter(c => c.id !== chapterId)
    setBook(b => b ? { ...b, chapters: updated } : b)
    if (activeChapter?.id === chapterId) setActiveChapter(updated[0] || null)
    toast.success('Chapter deleted')
  }

  async function updateBookMeta(field: string, value: string) {
    if (!book) return
    await fetch(`/api/books/${book.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ [field]: value }),
    })
    setBook(b => b ? { ...b, [field]: value } : b)
  }

  async function renameChapter(chapterId: string, title: string) {
    if (!book) return
    await fetch(`/api/books/${book.id}/chapters`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chapterId, title }),
    })
    setBook(b => b ? { ...b, chapters: b.chapters.map(c => c.id === chapterId ? { ...c, title } : c) } : b)
    if (activeChapter?.id === chapterId) setActiveChapter(a => a ? { ...a, title } : a)
  }

  function handleAIGenerated(text: string) {
    setActiveChapter(a => a ? { ...a, content: text } : a)
    handleContentChange(text)
  }

  if (loading) return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center">
      <div className="text-center">
        <Loader2 className="w-8 h-8 text-amber-500 animate-spin mx-auto mb-3" />
        <p className="text-slate-400">Loading book...</p>
      </div>
    </div>
  )
  if (!book) return null

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-slate-900 border-b border-slate-700 px-4 py-3 flex items-center gap-4 sticky top-0 z-40">
        <Link href="/" className="text-slate-400 hover:text-white transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div className="flex-1 min-w-0">
          {editingTitle ? (
            <input autoFocus defaultValue={book.title}
              onBlur={e => { updateBookMeta('title', e.target.value); setEditingTitle(false) }}
              onKeyDown={e => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
              className="bg-transparent text-white font-semibold text-lg w-full focus:outline-none border-b border-amber-500" />
          ) : (
            <button onClick={() => setEditingTitle(true)} className="text-white font-semibold text-lg truncate hover:text-amber-300 transition-colors text-left">
              {book.title}
            </button>
          )}
          <p className="text-slate-500 text-xs">
            {book.wordCount.toLocaleString()} words · {readingTime(book.wordCount)} read · {saving ? 'saving...' : 'saved'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {saving && <Loader2 className="w-4 h-4 text-amber-400 animate-spin" />}
          <button onClick={() => setAiOpen(!aiOpen)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${aiOpen ? 'bg-amber-500 text-slate-900' : 'bg-slate-700 text-white hover:bg-slate-600'}`}>
            <Sparkles className="w-4 h-4" /> AI
          </button>
          <ExportMenu bookId={book.id} />
          <button className="p-1.5 text-slate-400 hover:text-white transition-colors">
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden" style={{ height: 'calc(100vh - 57px)' }}>
        {/* Sidebar */}
        <aside className="w-60 bg-slate-800 border-r border-slate-700 flex flex-col overflow-hidden">
          <div className="p-3 border-b border-slate-700">
            <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Chapters</p>
          </div>
          <div className="flex-1 overflow-y-auto">
            {book.chapters.map((ch, i) => (
              <ChapterItem key={ch.id} chapter={ch} index={i}
                isActive={activeChapter?.id === ch.id}
                onClick={() => setActiveChapter(ch)}
                onDelete={() => deleteChapter(ch.id)}
                onRename={title => renameChapter(ch.id, title)} />
            ))}
          </div>
          <div className="p-3 border-t border-slate-700">
            <div className="flex gap-2">
              <input value={newChapterTitle} onChange={e => setNewChapterTitle(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && addChapter()}
                placeholder="Chapter title..."
                className="flex-1 bg-slate-700 border border-slate-600 rounded px-2 py-1.5 text-white text-xs placeholder-slate-500 focus:outline-none focus:border-amber-500" />
              <button onClick={addChapter} disabled={addingChapter}
                className="bg-amber-500 hover:bg-amber-400 text-slate-900 p-1.5 rounded transition-colors">
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </aside>

        {/* Editor */}
        <main className="flex-1 overflow-y-auto bg-slate-100">
          {activeChapter ? (
            <div className="max-w-3xl mx-auto py-10 px-4">
              <input value={activeChapter.title}
                onChange={e => setActiveChapter(a => a ? { ...a, title: e.target.value } : a)}
                onBlur={e => renameChapter(activeChapter.id, e.target.value)}
                className="w-full text-3xl font-bold text-slate-900 bg-transparent border-none outline-none mb-2 placeholder-slate-400"
                placeholder="Chapter title..." />
              <p className="text-slate-400 text-sm mb-6">
                {activeChapter.wordCount.toLocaleString()} words · {readingTime(activeChapter.wordCount)}
              </p>
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <TipTapEditor content={activeChapter.content} onChange={handleContentChange}
                  placeholder="Start writing, or use AI to generate content..." />
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-full text-slate-400">
              <div className="text-center">
                <BookOpen className="w-12 h-12 mx-auto mb-3 opacity-30" />
                <p>Select or create a chapter to start writing</p>
              </div>
            </div>
          )}
        </main>

        {aiOpen && (
          <AIPanel book={book} activeChapter={activeChapter}
            onGenerated={handleAIGenerated}
            onChaptersCreated={fetchBook}
            onClose={() => setAiOpen(false)} />
        )}
      </div>
    </div>
  )
}

function ChapterItem({ chapter, index, isActive, onClick, onDelete, onRename }: {
  chapter: Chapter; index: number; isActive: boolean
  onClick: () => void; onDelete: () => void; onRename: (t: string) => void
}) {
  const [editing, setEditing] = useState(false)
  return (
    <div className={`group relative flex items-center px-3 py-2.5 cursor-pointer transition-colors ${isActive ? 'bg-amber-500/10 border-r-2 border-amber-500' : 'hover:bg-slate-700/50'}`}
      onClick={onClick}>
      <span className="text-slate-500 text-xs w-5 shrink-0">{index + 1}</span>
      {editing ? (
        <input autoFocus defaultValue={chapter.title}
          onBlur={e => { onRename(e.target.value); setEditing(false) }}
          onKeyDown={e => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
          onClick={e => e.stopPropagation()}
          className="flex-1 bg-transparent text-white text-sm focus:outline-none border-b border-amber-500" />
      ) : (
        <span className={`flex-1 text-sm truncate ml-1 ${isActive ? 'text-amber-300 font-medium' : 'text-slate-300'}`}>
          {chapter.title}
        </span>
      )}
      <div className="opacity-0 group-hover:opacity-100 flex items-center gap-1 ml-1">
        <button onClick={e => { e.stopPropagation(); setEditing(true) }} className="p-0.5 text-slate-500 hover:text-white">
          <FileText className="w-3 h-3" />
        </button>
        <button onClick={e => { e.stopPropagation(); onDelete() }} className="p-0.5 text-slate-500 hover:text-red-400">
          <Trash2 className="w-3 h-3" />
        </button>
      </div>
    </div>
  )
}
