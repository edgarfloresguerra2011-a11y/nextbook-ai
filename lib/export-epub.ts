import Epub from 'epub-gen-memory'

interface ExportChapter { title: string; content: string }
interface ExportBookData { title: string; author: string; description?: string; chapters: ExportChapter[] }

export async function exportToEpub(book: ExportBookData): Promise<Buffer> {
  const epub = new Epub(
    {
      title: book.title,
      author: book.author,
      publisher: 'Nextbook AI',
      description: book.description ?? '',
      lang: 'en',
      css: `
        body { font-family: Georgia, serif; font-size: 1em; line-height: 1.7; margin: 1em 1.5em; color: #1a1a1a; }
        h1 { font-family: 'Helvetica Neue', sans-serif; font-size: 1.8em; color: #0d0d26; border-bottom: 2px solid #b8860b; padding-bottom: 0.3em; margin-bottom: 1em; }
        h2 { font-size: 1.3em; color: #333; margin-top: 1.5em; }
        p { margin-bottom: 1em; text-align: justify; }
        img { max-width: 100%; height: auto; display: block; margin: 1em auto; }
        .image-prompt { background: #f5f5dc; border-left: 4px solid #b8860b; padding: 1em; font-style: italic; color: #666; }
      `,
      content: book.chapters.map(ch => ({
        title: ch.title,
        data: ch.content || `<p><em>Content coming soon.</em></p>`,
      })),
    }
  )

  const content = await epub.genEpub()
  return Buffer.from(content)
}
