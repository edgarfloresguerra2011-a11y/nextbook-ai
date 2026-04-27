import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { updates } = await req.json()
    if (!updates || !Array.isArray(updates)) {
      return NextResponse.json({ error: 'Invalid updates payload' }, { status: 400 })
    }

    // Execute updates in a transaction
    await prisma.$transaction(
      updates.map((update: { id: string; order: number }) =>
        prisma.chapter.update({
          where: { id: update.id },
          data: { order: update.order },
        })
      )
    )

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('[CHAPTER_REORDER]', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
