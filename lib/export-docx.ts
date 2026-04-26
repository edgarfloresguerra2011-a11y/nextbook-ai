import { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, PageBreak, BorderStyle } from 'docx'

interface ExportChapter { title: string; content: string }
interface ExportBookData { title: string; author: string; description?: string; chapters: ExportChapter[] }

function stripHtml(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<\/h[1-6]>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ')
    .replace(/\n{3,}/g, '\n\n').trim()
}

export async function exportToDocx(book: ExportBookData): Promise<Buffer> {
  const sections = []

  for (const chapter of book.chapters) {
    const plain = stripHtml(chapter.content)
    const paragraphs = plain.split('\n\n').filter(p => p.trim())

    sections.push(
      new Paragraph({
        text: chapter.title,
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 400, after: 200 },
        border: { bottom: { color: 'B8860B', size: 6, style: BorderStyle.SINGLE } },
      }),
      ...paragraphs.map(p =>
        new Paragraph({
          children: [new TextRun({ text: p.trim(), size: 24, font: 'Georgia' })],
          spacing: { after: 160, line: 360 },
          alignment: AlignmentType.JUSTIFIED,
        })
      ),
      new Paragraph({ children: [new PageBreak()] })
    )
  }

  const doc = new Document({
    creator: book.author,
    title: book.title,
    description: book.description ?? '',
    sections: [{
      properties: {},
      children: [
        new Paragraph({
          children: [new TextRun({ text: book.title, bold: true, size: 56, font: 'Calibri', color: '0D0D26' })],
          alignment: AlignmentType.CENTER,
          spacing: { before: 2000, after: 400 },
        }),
        new Paragraph({
          children: [new TextRun({ text: `by ${book.author}`, size: 28, color: 'B8860B', italics: true })],
          alignment: AlignmentType.CENTER,
          spacing: { after: 200 },
        }),
        new Paragraph({ children: [new PageBreak()] }),
        ...sections,
      ],
    }],
  })

  return Packer.toBuffer(doc)
}
