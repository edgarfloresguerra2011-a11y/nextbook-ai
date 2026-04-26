"use client"
import { useEditor, EditorContent } from "@tiptap/react"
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
  Image as ImgIcon, Link as LinkIcon, GitBranch, Palette, Copy, Check
} from "lucide-react"
import { DiagramBlock } from "./DiagramBlock"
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
        class: "prose max-w-none focus:outline-none min-h-[500px] p-8",
        style: `font-family: ${fontFamily}; font-size: ${fontSize}pt; line-height: ${lineSpacing};`,
      },
    },
  })

  useEffect(() => {
    if (editor && content !== editor.getHTML()) editor.commands.setContent(content, false)
  }, [content, editor])

  useEffect(() => {
    if (editor) {
      editor.view.dom.setAttribute("style",
        `font-family: ${fontFamily}; font-size: ${fontSize}pt; line-height: ${lineSpacing};`)
    }
  }, [editor, fontFamily, fontSize, lineSpacing])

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

  if (!editor) return null

  const tb = (active: boolean) =>
    `p-1.5 rounded transition-colors ${active ? "bg-amber-100 text-amber-700" : "text-slate-500 hover:bg-slate-100 hover:text-slate-800"}`
  const sep = <div className="w-px h-5 bg-slate-200 mx-1" />

  const COLORS = ["#000000","#DC2626","#D97706","#059669","#2563EB","#7C3AED","#DB2777","#64748B"]

  return (
    <div className="flex flex-col">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-0.5 px-3 py-2 border-b border-slate-200 bg-slate-50 sticky top-[57px] z-10">
        {/* History */}
        <div className="flex items-center gap-0.5">
          <button onClick={() => editor.chain().focus().undo().run()} className={tb(false)} title="Undo"><Undo className="w-4 h-4" /></button>
          <button onClick={() => editor.chain().focus().redo().run()} className={tb(false)} title="Redo"><Redo className="w-4 h-4" /></button>
        </div>
        {sep}
        {/* Block type */}
        <select onChange={e => {
          const v = e.target.value
          if (v === "p") editor.chain().focus().setParagraph().run()
          else editor.chain().focus().toggleHeading({ level: parseInt(v) as 1|2|3 }).run()
        }} className="text-xs text-slate-600 bg-transparent border border-slate-200 rounded px-1.5 py-1 focus:outline-none">
          <option value="p">Paragraph</option>
          <option value="1">Heading 1</option>
          <option value="2">Heading 2</option>
          <option value="3">Heading 3</option>
        </select>
        {sep}
        {/* Text style */}
        <div className="flex items-center gap-0.5">
          <button onClick={() => editor.chain().focus().toggleBold().run()} className={tb(editor.isActive("bold"))}><Bold className="w-4 h-4" /></button>
          <button onClick={() => editor.chain().focus().toggleItalic().run()} className={tb(editor.isActive("italic"))}><Italic className="w-4 h-4" /></button>
          <button onClick={() => editor.chain().focus().toggleUnderline().run()} className={tb(editor.isActive("underline"))}><ULine className="w-4 h-4" /></button>
          <button onClick={() => editor.chain().focus().toggleStrike().run()} className={tb(editor.isActive("strike"))}><Strikethrough className="w-4 h-4" /></button>
        </div>
        {sep}
        {/* Alignment */}
        <div className="flex items-center gap-0.5">
          <button onClick={() => editor.chain().focus().setTextAlign("left").run()} className={tb(editor.isActive({ textAlign: "left" }))}><AlignLeft className="w-4 h-4" /></button>
          <button onClick={() => editor.chain().focus().setTextAlign("center").run()} className={tb(editor.isActive({ textAlign: "center" }))}><AlignCenter className="w-4 h-4" /></button>
          <button onClick={() => editor.chain().focus().setTextAlign("right").run()} className={tb(editor.isActive({ textAlign: "right" }))}><AlignRight className="w-4 h-4" /></button>
          <button onClick={() => editor.chain().focus().setTextAlign("justify").run()} className={tb(editor.isActive({ textAlign: "justify" }))}><AlignJustify className="w-4 h-4" /></button>
        </div>
        {sep}
        {/* Lists */}
        <div className="flex items-center gap-0.5">
          <button onClick={() => editor.chain().focus().toggleBulletList().run()} className={tb(editor.isActive("bulletList"))}><List className="w-4 h-4" /></button>
          <button onClick={() => editor.chain().focus().toggleOrderedList().run()} className={tb(editor.isActive("orderedList"))}><ListOrdered className="w-4 h-4" /></button>
          <button onClick={() => editor.chain().focus().toggleBlockquote().run()} className={tb(editor.isActive("blockquote"))}><Quote className="w-4 h-4" /></button>
          <button onClick={() => editor.chain().focus().setHorizontalRule().run()} className={tb(false)}><Minus className="w-4 h-4" /></button>
        </div>
        {sep}
        {/* Colors */}
        <div className="flex items-center gap-0.5">
          <Palette className="w-3.5 h-3.5 text-slate-400" />
          {COLORS.map(c => (
            <button key={c} onClick={() => editor.chain().focus().setColor(c).run()}
              className="w-4 h-4 rounded-full border border-white/30 hover:scale-125 transition-transform"
              style={{ backgroundColor: c }} title={c} />
          ))}
        </div>
        {sep}
        {/* Media */}
        <div className="flex items-center gap-0.5">
          <button onClick={addImage} className={tb(false)} title="Insert image from URL"><ImgIcon className="w-4 h-4" /></button>
          {onImagePrompt && (
            <button onClick={onImagePrompt} className={tb(false)} title="Generate image prompt (AI)">
              <span className="text-xs font-bold">AI✨</span>
            </button>
          )}
          <button onClick={setLink} className={tb(editor.isActive("link"))} title="Link"><LinkIcon className="w-4 h-4" /></button>
          <button onClick={() => setShowDiagram(!showDiagram)} className={tb(showDiagram)} title="Mermaid diagram">
            <GitBranch className="w-4 h-4" />
          </button>
          <button onClick={copyContent} className={tb(false)} title="Copy text">
            {copyDone ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Diagram block (inserted above editor) */}
      {showDiagram && (
        <div className="border-b border-slate-200 p-4 bg-slate-50">
          <DiagramBlock code={diagramCode} onChange={setDiagramCode} />
        </div>
      )}

      <EditorContent editor={editor} />
    </div>
  )
}
