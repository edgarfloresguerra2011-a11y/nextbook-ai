import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(_: NextRequest, { params }: { params: { id: string } }) {
  try {
    const book = await prisma.book.findUnique({
      where: { id: params.id },
      include: { chapters: { orderBy: { order: 'asc' } } },
    })
    if (!book) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json(book)
  } catch {
    return NextResponse.json({ error: 'Failed to fetch book' }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const body = await req.json()
    const book = await prisma.book.update({
      where: { id: params.id },
      data: {
        ...(body.title && { title: body.title }),
        ...(body.author !== undefined && { author: body.author }),
        ...(body.description !== undefined && { description: body.description }),
        ...(body.genre !== undefined && { genre: body.genre }),
        ...(body.language !== undefined && { language: body.language }),
        ...(body.status !== undefined && { status: body.status }),
        ...(body.coverPrompt !== undefined && { coverPrompt: body.coverPrompt }),
      },
    })
    return NextResponse.json(book)
  } catch {
    return NextResponse.json({ error: 'Failed to update book' }, { status: 500 })
  }
}

export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  try {
    await prisma.book.delete({ where: { id: params.id } })
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Failed to delete book' }, { status: 500 })
  }
}
