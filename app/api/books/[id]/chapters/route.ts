import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { wordCount } from '@/lib/utils'

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const body = await req.json()
    const { title } = body

    const lastChapter = await prisma.chapter.findFirst({
      where: { bookId: params.id },
      orderBy: { order: 'desc' },
    })
    const order = (lastChapter?.order ?? 0) + 1

    const chapter = await prisma.chapter.create({
      data: { title: title || `Chapter ${order}`, order, bookId: params.id, content: '' },
    })
    return NextResponse.json(chapter, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Failed to create chapter' }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const body = await req.json()
    const { chapterId, title, content } = body

    const wc = content ? wordCount(content) : undefined

    const chapter = await prisma.chapter.update({
      where: { id: chapterId },
      data: {
        ...(title !== undefined && { title }),
        ...(content !== undefined && { content }),
        ...(wc !== undefined && { wordCount: wc }),
      },
    })

    // Update book total word count
    const allChapters = await prisma.chapter.findMany({ where: { bookId: params.id } })
    const total = allChapters.reduce((sum, c) => sum + c.wordCount, 0)
    await prisma.book.update({ where: { id: params.id }, data: { wordCount: total } })

    return NextResponse.json(chapter)
  } catch {
    return NextResponse.json({ error: 'Failed to update chapter' }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { chapterId } = await req.json()
    await prisma.chapter.delete({ where: { id: chapterId } })
    // Reorder remaining chapters
    const remaining = await prisma.chapter.findMany({
      where: { bookId: params.id },
      orderBy: { order: 'asc' },
    })
    for (let i = 0; i < remaining.length; i++) {
      await prisma.chapter.update({ where: { id: remaining[i].id }, data: { order: i + 1 } })
    }
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Failed to delete chapter' }, { status: 500 })
  }
}
