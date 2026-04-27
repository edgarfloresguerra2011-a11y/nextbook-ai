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
import { MagicConnectionModal } from '@/components/book/MagicConnectionModal'
import { wordCount, readingTime } from '@/lib/utils'
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors, DragEndEvent } from '@dnd-kit/core'
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical } from 'lucide-react'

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
  const [showMagicQR, setShowMagicQR] = useState(false)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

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
    try {
      await fetch(`/api/books/${book.id}/chapters`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chapterId: activeChapter.id, content }),
      })
    } catch (e) {
      console.error('Save failed:', e)
    }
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
    try {
      await fetch(`/api/books/${book.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [field]: value }),
      })
      setBook(b => b ? { ...b, [field]: value } : b)
    } catch (e) {
      toast.error('Failed to update book details')
    }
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

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!book || !over || active.id === over.id) return

    const oldIndex = book.chapters.findIndex(c => c.id === active.id)
    const newIndex = book.chapters.findIndex(c => c.id === over.id)

    const newChapters = arrayMove(book.chapters, oldIndex, newIndex)
    const updatedChapters = newChapters.map((ch, i) => ({ ...ch, order: i + 1 }))
    
    setBook(b => b ? { ...b, chapters: updatedChapters } : b)

    // Fire API call to update order
    try {
      await fetch(`/api/books/${book.id}/chapters/reorder`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ updates: updatedChapters.map(c => ({ id: c.id, order: c.order })) }),
      })
    } catch (e) {
      toast.error('Failed to save chapter order')
    }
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
    <div className="min-h-screen bg-slate-50 flex flex-col print:bg-white">
      <header className="bg-slate-900 border-b border-slate-700 px-4 py-3 flex items-center gap-4 sticky top-0 z-40 print:hidden">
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
          <button onClick={() => setShowMagicQR(true)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium bg-indigo-500/10 text-indigo-400 hover:bg-indigo-500/20 border border-indigo-500/20 transition-colors" title="Vincula el Cerebro">
            <Settings className="w-4 h-4" /> <span className="hidden sm:inline">Vincular Cerebro</span>
          </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden h-[calc(100vh-57px)] print:h-auto print:overflow-visible">
        {/* Sidebar */}
        <aside className="w-60 bg-slate-800 border-r border-slate-700 flex flex-col overflow-hidden print:hidden">
          <div id="editor-toolbar-portal"></div>
          <div className="p-3 border-b border-slate-700">
            <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Chapters</p>
          </div>
          <div className="flex-1 overflow-y-auto overflow-x-hidden">
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
              <SortableContext items={book.chapters.map(c => c.id)} strategy={verticalListSortingStrategy}>
                {book.chapters.map((ch, i) => (
                  <ChapterItem key={ch.id} chapter={ch} index={i}
                    isActive={activeChapter?.id === ch.id}
                    onClick={() => setActiveChapter(ch)}
                    onDelete={() => deleteChapter(ch.id)}
                    onRename={title => renameChapter(ch.id, title)} />
                ))}
              </SortableContext>
            </DndContext>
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
        <main className="flex-1 overflow-y-auto bg-slate-100 pb-32 print:overflow-visible print:bg-white print:p-0">
          {activeChapter ? (
            <div className="w-full flex flex-col h-full print:h-auto">
              <div className="max-w-[800px] mx-auto w-full pt-10 px-4 pb-4 print:hidden">
                <input value={activeChapter.title}
                  onChange={e => setActiveChapter(a => a ? { ...a, title: e.target.value } : a)}
                  onBlur={e => renameChapter(activeChapter.id, e.target.value)}
                  className="w-full text-3xl font-bold text-slate-900 bg-transparent border-none outline-none mb-2 placeholder-slate-400"
                  placeholder="Chapter title..." />
                <p className="text-slate-400 text-sm mb-2">
                  {activeChapter.wordCount.toLocaleString()} words · {readingTime(activeChapter.wordCount)}
                </p>
              </div>
              <div className="w-full flex-1">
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
      {showMagicQR && <MagicConnectionModal onClose={() => setShowMagicQR(false)} />}
    </div>
  )
}

function ChapterItem({ chapter, index, isActive, onClick, onDelete, onRename }: {
  chapter: Chapter; index: number; isActive: boolean
  onClick: () => void; onDelete: () => void; onRename: (t: string) => void
}) {
  const [editing, setEditing] = useState(false)
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: chapter.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 10 : 1,
  }

  return (
    <div ref={setNodeRef} style={style} className={`group relative flex items-center px-2 py-2 cursor-pointer transition-colors ${isActive ? 'bg-amber-500/10 border-r-2 border-amber-500' : 'hover:bg-slate-700/50'}`}
      onClick={onClick}>
      <button {...attributes} {...listeners} className="p-1 mr-1 text-slate-600 hover:text-slate-400 cursor-grab active:cursor-grabbing">
        <GripVertical className="w-3.5 h-3.5" />
      </button>
      <span className="text-slate-500 text-xs w-4 shrink-0">{index + 1}</span>
      {editing ? (
        <input autoFocus defaultValue={chapter.title}
          onBlur={e => { onRename(e.target.value); setEditing(false) }}
          onKeyDown={e => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
          onClick={e => e.stopPropagation()}
          className="flex-1 bg-transparent text-white text-sm focus:outline-none border-b border-amber-500 min-w-0" />
      ) : (
        <span className={`flex-1 text-sm truncate ml-1 ${isActive ? 'text-amber-300 font-medium' : 'text-slate-300'}`}>
          {chapter.title}
        </span>
      )}
      <div className="opacity-0 group-hover:opacity-100 flex items-center gap-1 ml-1 bg-slate-800/80 px-1 rounded absolute right-1">
        <button onClick={e => { e.stopPropagation(); setEditing(true) }} className="p-1 text-slate-400 hover:text-white">
          <FileText className="w-3 h-3" />
        </button>
        <button onClick={e => { e.stopPropagation(); onDelete() }} className="p-1 text-slate-400 hover:text-red-400">
          <Trash2 className="w-3 h-3" />
        </button>
      </div>
    </div>
  )
}
