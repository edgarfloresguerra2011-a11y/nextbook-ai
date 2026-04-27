"use client"
import { useEditor, EditorContent } from "@tiptap/react"
import { createPortal } from "react-dom"
import StarterKit from "@tiptap/starter-kit"
import Image from "@tiptap/extension-image"
import Link from "@tiptap/extension-link"
import Placeholder from "@tiptap/extension-placeholder"
import TextAlign from "@tiptap/extension-text-align"
import Underline from "@tiptap/extension-underline"
import { TextStyle } from "@tiptap/extension-text-style"
import { Color } from "@tiptap/extension-color"
import { useEffect, useCallback, useState } from "react"
import {
  Bold, Italic, Underline as ULine, Strikethrough,
  AlignLeft, AlignCenter, AlignRight, AlignJustify,
  List, ListOrdered, Quote, Minus, Undo, Redo,
  Image as ImgIcon, Link as LinkIcon, GitBranch, Palette, Copy, Check, Sparkles, Loader2,
  Paintbrush, Grid, ListTodo, Video
} from "lucide-react"

const THEMES: Record<string, { label: string, className: string }> = {
  modern: { label: "Minimalist Tech", className: "prose-slate font-sans" },
  classic: { label: "Classic Editorial", className: "prose-stone font-serif" },
  cooking: { label: "Organic Cooking", className: "prose-orange font-serif prose-headings:text-orange-800 prose-a:text-orange-600" },
  finance: { label: "Finance Elite", className: "prose-slate font-sans prose-headings:text-emerald-800 prose-a:text-emerald-600" },
  technical: { label: "Dev/Technical", className: "prose-neutral font-mono prose-headings:text-indigo-900 prose-a:text-indigo-600" }
}
import { DiagramBlock } from "./DiagramBlock"
import { TemplateGallery } from "../book/TemplateGallery"
import { toast } from "sonner"

interface Props {
  content: string
  onChange: (html: string) => void
  placeholder?: string
  fontFamily?: string
  fontSize?: number
  lineSpacing?: number
  onImagePrompt?: () => void
}

export function TipTapEditor({ content, onChange, placeholder, fontFamily = "Georgia", fontSize = 11, lineSpacing = 1.6, onImagePrompt }: Props) {
  const [showDiagram, setShowDiagram] = useState(false)
  const [diagramCode, setDiagramCode] = useState("graph LR\n  A[Start] --> B[Process]\n  B --> C[End]")
  const [copyDone, setCopyDone] = useState(false)
  const [isRegenerating, setIsRegenerating] = useState(false)
  const [activeTheme, setActiveTheme] = useState<keyof typeof THEMES>('modern')
  const [mounted, setMounted] = useState(false)

  useEffect(() => setMounted(true), [])

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit,
      Underline,
      TextStyle,
      Color,
      Image.configure({ inline: false, allowBase64: true }),
      Link.configure({ openOnClick: false }),
      Placeholder.configure({ placeholder: placeholder || "Start writing, or use AI →" }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
    ],
    content,
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
    editorProps: {
      attributes: {
        class: "focus:outline-none",
      },
      handleDrop: function(view, event, slice, moved) {
        if (!moved && event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0]) {
          const file = event.dataTransfer.files[0];
          if (file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = (e) => {
              if (e.target?.result) {
                const { schema } = view.state;
                const coordinates = view.posAtCoords({ left: event.clientX, top: event.clientY });
                if (coordinates) {
                  const node = schema.nodes.image.create({ src: e.target.result });
                  const transaction = view.state.tr.insert(coordinates.pos, node);
                  view.dispatch(transaction);
                }
              }
            };
            reader.readAsDataURL(file);
            return true; // handled
          }
        }
        return false;
      }
    },
  })

  useEffect(() => {
    if (editor && content !== editor.getHTML()) editor.commands.setContent(content, false)
  }, [content, editor])

  const addImage = useCallback(() => {
    const url = window.prompt("Image URL:")
    if (url && editor) editor.chain().focus().setImage({ src: url }).run()
  }, [editor])

  const setLink = useCallback(() => {
    const url = window.prompt("URL:")
    if (url && editor) editor.chain().focus().setLink({ href: url }).run()
  }, [editor])

  function copyContent() {
    if (!editor) return
    navigator.clipboard.writeText(editor.getText())
    setCopyDone(true)
    setTimeout(() => setCopyDone(false), 2000)
  }

  const handleAIRegenerate = async () => {
    if (!editor) return
    const { from, to } = editor.state.selection
    const text = editor.state.doc.textBetween(from, to, ' ')
    if (!text) return

    setIsRegenerating(true)
    try {
      const res = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'inline', prompt: text, language: 'es' })
      })
      const data = await res.json()
      if (data.text) {
        editor.chain().focus().insertContentAt({ from, to }, data.text).run()
        toast.success("AI Regeneration complete")
      } else {
        throw new Error(data.error || "Failed")
      }
    } catch (e) {
      toast.error("Generation failed")
    } finally {
      setIsRegenerating(false)
    }
  }

  if (!editor) return null

  const tb = (active: boolean) =>
    `p-1.5 rounded transition-all ${active ? "bg-amber-500/20 text-amber-500" : "text-slate-400 hover:bg-slate-700 hover:text-white"}`
  const sep = <div className="w-px h-5 bg-slate-700 mx-1" />

  const COLORS = ["#000000","#DC2626","#D97706","#059669","#2563EB","#7C3AED","#DB2777","#64748B"]

  const toolbarContent = (
    <div className="flex flex-col gap-2 p-3 bg-slate-800 w-full shrink-0">
      {/* Plantillas Prominent Button */}
      <div className="w-full">
        <TemplateGallery onSelect={(html) => editor.chain().focus().insertContent(html).run()} />
      </div>

      <div className="flex flex-wrap items-center gap-1">
        {/* History */}
        <button onClick={() => editor.chain().focus().undo().run()} className={tb(false)} title="Deshacer"><Undo className="w-4 h-4" /></button>
        <button onClick={() => editor.chain().focus().redo().run()} className={tb(false)} title="Rehacer"><Redo className="w-4 h-4" /></button>
        {sep}

        {/* Style & Theme */}
        <div className="flex items-center gap-1 w-full mt-1">
          <Paintbrush className="w-3 h-3 text-slate-400" />
          <select value={activeTheme} onChange={e => setActiveTheme(e.target.value)}
            className="text-[10px] text-amber-500 font-bold bg-amber-500/10 border border-amber-500/20 rounded px-1.5 py-1 focus:outline-none hover:bg-amber-500/20 transition-colors cursor-pointer flex-1 uppercase">
            {Object.entries(THEMES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
        </div>
        {sep}

        {/* Block type */}
        <select onChange={e => {
          const v = e.target.value
          if (v === "p") editor.chain().focus().setParagraph().run()
          else editor.chain().focus().toggleHeading({ level: parseInt(v) as 1|2|3 }).run()
        }} className="text-xs text-slate-300 bg-slate-700 border-none rounded px-1.5 py-1 focus:outline-none hover:bg-slate-600 transition-colors appearance-none cursor-pointer flex-1">
          <option value="p">Párrafo</option>
          <option value="1">Tit 1</option>
          <option value="2">Tit 2</option>
          <option value="3">Tit 3</option>
        </select>
        {sep}

        {/* Text style */}
        <button onClick={() => editor.chain().focus().toggleBold().run()} className={tb(editor.isActive("bold"))} title="Negrita"><Bold className="w-4 h-4" /></button>
        <button onClick={() => editor.chain().focus().toggleItalic().run()} className={tb(editor.isActive("italic"))} title="Cursiva"><Italic className="w-4 h-4" /></button>
        <button onClick={() => editor.chain().focus().toggleUnderline().run()} className={tb(editor.isActive("underline"))} title="Subrayado"><ULine className="w-4 h-4" /></button>
        <button onClick={() => editor.chain().focus().toggleStrike().run()} className={tb(editor.isActive("strike"))} title="Tachado"><Strikethrough className="w-4 h-4" /></button>
        {sep}

        {/* Alignment */}
        <button onClick={() => editor.chain().focus().setTextAlign("left").run()} className={tb(editor.isActive({ textAlign: "left" }))} title="Alinear Izquierda"><AlignLeft className="w-4 h-4" /></button>
        <button onClick={() => editor.chain().focus().setTextAlign("center").run()} className={tb(editor.isActive({ textAlign: "center" }))} title="Centrar"><AlignCenter className="w-4 h-4" /></button>
        <button onClick={() => editor.chain().focus().setTextAlign("right").run()} className={tb(editor.isActive({ textAlign: "right" }))} title="Alinear Derecha"><AlignRight className="w-4 h-4" /></button>
        <button onClick={() => editor.chain().focus().setTextAlign("justify").run()} className={tb(editor.isActive({ textAlign: "justify" }))} title="Justificar"><AlignJustify className="w-4 h-4" /></button>
        {sep}

        {/* Lists */}
        <button onClick={() => editor.chain().focus().toggleBulletList().run()} className={tb(editor.isActive("bulletList"))} title="Viñetas"><List className="w-4 h-4" /></button>
        <button onClick={() => editor.chain().focus().toggleOrderedList().run()} className={tb(editor.isActive("orderedList"))} title="Lista Numerada"><ListOrdered className="w-4 h-4" /></button>
        <button onClick={() => editor.chain().focus().toggleBlockquote().run()} className={tb(editor.isActive("blockquote"))} title="Cita"><Quote className="w-4 h-4" /></button>
        <button onClick={() => editor.chain().focus().setHorizontalRule().run()} className={tb(false)} title="Línea Separadora"><Minus className="w-4 h-4" /></button>
        {sep}

        {/* Media & Tools */}
        <button onClick={addImage} className={tb(false)} title="Insertar Imagen por URL"><ImgIcon className="w-4 h-4" /></button>
        <button onClick={setLink} className={tb(editor.isActive("link"))} title="Insertar Enlace"><LinkIcon className="w-4 h-4" /></button>
        <button onClick={() => setShowDiagram(!showDiagram)} className={tb(showDiagram)} title="Diagrama Mermaid">
          <GitBranch className="w-4 h-4" />
        </button>
        <button onClick={copyContent} className={tb(false)} title="Copiar todo el texto">
          {copyDone ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
        </button>
        {sep}
        
        {/* Colors */}
        <div className="flex items-center gap-1 px-1 py-1 w-full justify-between mt-1">
          {COLORS.map(c => (
            <button key={c} onClick={() => editor.chain().focus().setColor(c).run()}
              className="w-4 h-4 rounded-full border border-slate-600 hover:scale-125 transition-transform"
              style={{ backgroundColor: c }} title={c} />
          ))}
        </div>
      </div>

      {/* Smart Nodes */}
      <div className="flex flex-col gap-2 mt-2">
        <label className="text-[10px] text-slate-500 uppercase tracking-wider font-bold px-1">Nodos Inteligentes</label>
        <div className="grid grid-cols-3 gap-1">
          <button onClick={() => {
            editor.chain().focus().insertContent(`
              <table style="width: 100%; border-collapse: separate; border-spacing: 8px;">
                <tbody>
                  <tr>
                    <td style="border: 1px solid #e2e8f0; padding: 16px; background-color: #f8fafc; border-radius: 8px;"><strong>🎯 Punto 1</strong><br>Descripción corta aquí</td>
                    <td style="border: 1px solid #e2e8f0; padding: 16px; background-color: #f8fafc; border-radius: 8px;"><strong>💡 Punto 2</strong><br>Descripción corta aquí</td>
                  </tr>
                  <tr>
                    <td colspan="2" style="border: 1px solid #e2e8f0; padding: 16px; background-color: #f8fafc; border-radius: 8px;"><strong>🚀 Acción Principal</strong><br>Describe el paso a paso accionable.</td>
                  </tr>
                </tbody>
              </table>
              <p></p>
            `).run()
          }} className="flex flex-col items-center justify-center gap-1 p-2 rounded-lg bg-slate-700/50 text-slate-300 hover:bg-indigo-500/20 hover:text-indigo-400 border border-slate-600 hover:border-indigo-500/30 transition-colors" title="Bento Grid">
            <Grid className="w-4 h-4" />
            <span className="text-[9px] font-bold">Bento</span>
          </button>
          
          <button onClick={() => {
            editor.chain().focus().insertContent(`
              <ul>
                <li>[ ] <strong>Paso 1:</strong> Define el objetivo.</li>
                <li>[ ] <strong>Paso 2:</strong> Prepara las herramientas.</li>
                <li>[ ] <strong>Paso 3:</strong> Ejecuta la estrategia.</li>
              </ul>
              <p></p>
            `).run()
          }} className="flex flex-col items-center justify-center gap-1 p-2 rounded-lg bg-slate-700/50 text-slate-300 hover:bg-emerald-500/20 hover:text-emerald-400 border border-slate-600 hover:border-emerald-500/30 transition-colors" title="Checklist Accionable">
            <ListTodo className="w-4 h-4" />
            <span className="text-[9px] font-bold">Checklist</span>
          </button>

          <button onClick={() => {
            editor.chain().focus().insertContent(`
              <blockquote style="border-left: 4px solid #ef4444; background: #fef2f2; padding: 1rem; color: #b91c1c; border-radius: 0 8px 8px 0;">
                <strong>🎥 [YOUTUBE_VIDEO_EMBED]</strong><br>
                <em>Reemplaza este bloque con el enlace de tu video.</em>
              </blockquote>
              <p></p>
            `).run()
          }} className="flex flex-col items-center justify-center gap-1 p-2 rounded-lg bg-slate-700/50 text-slate-300 hover:bg-red-500/20 hover:text-red-400 border border-slate-600 hover:border-red-500/30 transition-colors" title="Video Placeholder">
            <Video className="w-4 h-4" />
            <span className="text-[9px] font-bold">Video</span>
          </button>
        </div>
      </div>

      {/* AI Tools */}
      <div className="flex flex-col gap-2 mt-2">
        {onImagePrompt && (
          <button onClick={onImagePrompt} className="w-full flex items-center justify-center gap-2 p-2 rounded-lg bg-amber-500/10 text-amber-500 hover:bg-amber-500/20 border border-amber-500/20 transition-colors" title="Generar Prompt de Imagen IA">
            <Sparkles className="w-4 h-4" />
            <span className="text-xs font-bold">Generador Imagen IA</span>
          </button>
        )}
        <button onClick={handleAIRegenerate} disabled={isRegenerating} className="w-full flex items-center justify-center gap-2 p-2 rounded-lg bg-indigo-500/10 text-indigo-400 hover:bg-indigo-500/20 border border-indigo-500/20 disabled:opacity-50 transition-colors" title="Reescribir selección con IA">
          {isRegenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          <span className="text-xs font-bold">Mejorar Texto IA</span>
        </button>
      </div>
    </div>
  )

  const portalTarget = typeof document !== 'undefined' ? document.getElementById('editor-toolbar-portal') : null;

  return (
    <div className="flex flex-col items-center w-full min-h-full bg-slate-300 print:bg-white print:p-0">
      {portalTarget && createPortal(<div className="print:hidden">{toolbarContent}</div>, portalTarget)}

      {/* Editor Workspace */}
      <div className="flex-1 w-full pt-16 pb-60 overflow-y-auto print:pt-0 print:pb-0 print:overflow-visible">
        <div className="ProseMirror-container print:hidden">
          <EditorContent editor={editor} />
        </div>
        {/* Print view helper */}
        <div className="hidden print:block print-container">
          <EditorContent editor={editor} />
        </div>
      </div>
    </div>
  )
}
