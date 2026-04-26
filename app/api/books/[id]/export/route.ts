import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { exportToPDF } from '@/lib/export-pdf'
import { exportToDocx } from '@/lib/export-docx'
import { exportToEpub } from '@/lib/export-epub'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function makeResponse(bytes: any, contentType: string, filename: string): Response {
  return new Response(bytes.buffer ?? bytes, {
    status: 200,
    headers: {
      'Content-Type': contentType,
      'Content-Disposition': `attachment; filename="${filename}"`,
    },
  })
}

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const format = req.nextUrl.searchParams.get('format') || 'pdf'
    const book = await prisma.book.findUnique({
      where: { id: params.id },
      include: { chapters: { orderBy: { order: 'asc' } } },
    })
    if (!book) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    const data = {
      title: book.title,
      author: book.author,
      description: book.description ?? '',
      chapters: book.chapters.map(c => ({ title: c.title, content: c.content })),
    }
    const slug = book.title.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '').slice(0, 40) || 'book'

    if (format === 'pdf') {
      const bytes = await exportToPDF(data)
      return makeResponse(bytes, 'application/pdf', `${slug}.pdf`)
    }
    if (format === 'docx') {
      const bytes = await exportToDocx(data)
      return makeResponse(bytes, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', `${slug}.docx`)
    }
    if (format === 'epub') {
      const bytes = await exportToEpub(data)
      return makeResponse(bytes, 'application/epub+zip', `${slug}.epub`)
    }
    return NextResponse.json({ error: 'Invalid format' }, { status: 400 })
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Export failed'
    console.error('[Export]', e)
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
