import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    const books = await prisma.book.findMany({
      orderBy: { updatedAt: 'desc' },
      include: { chapters: { select: { id: true, title: true, order: true, wordCount: true } } },
    })
    return NextResponse.json(books)
  } catch (e) {
    return NextResponse.json({ error: 'Failed to fetch books' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { title, author, description, genre, language } = body
    if (!title) return NextResponse.json({ error: 'Title required' }, { status: 400 })

    const book = await prisma.book.create({
      data: { title, author: author || 'Author', description, genre: genre || 'Non-Fiction', language: language || 'en' },
    })
    return NextResponse.json(book, { status: 201 })
  } catch (e) {
    return NextResponse.json({ error: 'Failed to create book' }, { status: 500 })
  }
}
