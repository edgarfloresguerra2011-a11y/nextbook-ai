import { NextRequest, NextResponse } from 'next/server'
import { generateText, generateImagePrompt } from '@/lib/ai'
import { prisma } from '@/lib/prisma'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { type, bookId, chapterId, prompt, bookTitle, chapterTitle, genre, audience, tone, language } = body

    const systemPrompt = `You are a professional ebook writer specializing in ${genre || 'Non-Fiction'}.
Write EVERYTHING in ${language === 'es' ? 'Spanish (Español)' : 'English'}.
Target audience: ${audience || 'general readers'}.
Tone: ${tone || 'professional and engaging'}.
Format output as clean HTML using only <h2>, <p>, <strong>, <em>, <ul>, <li> tags.`

    if (type === 'outline') {
      const { text, provider } = await generateText({
        systemPrompt,
        prompt: `Create a detailed ${body.numChapters || 10}-chapter outline for an ebook titled "${bookTitle}".
Topic: ${prompt}
Return ONLY a JSON array like: [{"title":"Chapter 1: ...","summary":"..."}]
No markdown, no explanation, just the JSON array.`,
        maxTokens: 2048,
        temperature: 0.7,
      })
      const match = text.match(/\[[\s\S]*\]/)
      const chapters = match ? JSON.parse(match[0]) : []
      return NextResponse.json({ chapters, provider })
    }

    if (type === 'chapter') {
      const { text, provider } = await generateText({
        systemPrompt,
        prompt: `Write a complete chapter for the ebook "${bookTitle}".
Chapter: "${chapterTitle}"
Context: ${prompt || 'Write a comprehensive, engaging chapter on this topic.'}
Requirements: 800-1200 words, HTML formatted, include practical examples, end with key takeaways.`,
        maxTokens: 4096,
        temperature: 0.75,
      })

      if (chapterId) {
        const { wordCount } = await import('@/lib/utils')
        const wc = wordCount(text)
        await prisma.chapter.update({ where: { id: chapterId }, data: { content: text, wordCount: wc } })
        if (bookId) {
          const all = await prisma.chapter.findMany({ where: { bookId } })
          const total = all.reduce((s, c) => s + c.wordCount, 0)
          await prisma.book.update({ where: { id: bookId }, data: { wordCount: total } })
        }
      }
      return NextResponse.json({ text, provider })
    }

    if (type === 'image_prompt') {
      const ip = generateImagePrompt({
        bookTitle: bookTitle || 'Book',
        chapterTitle: chapterTitle || 'Chapter',
        description: prompt || 'professional illustration',
      })
      return NextResponse.json({ prompt: ip, provider: 'offline' })
    }

    if (type === 'inline') {
      const { text, provider } = await generateText({
        systemPrompt: `You are an expert editor. Rewrite or expand the user's text to be more professional, engaging, and suitable for a high-quality ebook. Format as clean HTML if needed, but keep it concise if the input is short. Language: ${language === 'es' ? 'Spanish' : 'English'}.`,
        prompt: `Rewrite/Expand this text:\n\n"${prompt}"`,
        maxTokens: 1024,
        temperature: 0.7,
      })
      return NextResponse.json({ text, provider })
    }

    if (type === 'full_book') {
      const { text: outlineText, provider } = await generateText({
        systemPrompt,
        prompt: `Create a ${body.numChapters || 8}-chapter outline for "${bookTitle}". Topic: ${prompt}.
Return ONLY JSON array: [{"title":"...","summary":"..."}]`,
        maxTokens: 1024,
      })
      const match = outlineText.match(/\[[\s\S]*\]/)
      const chapters = match ? JSON.parse(match[0]) : []

      if (bookId && chapters.length) {
        await prisma.chapter.deleteMany({ where: { bookId } })
        for (let i = 0; i < chapters.length; i++) {
          await prisma.chapter.create({ data: { title: chapters[i].title, order: i + 1, bookId, content: '' } })
        }
      }
      return NextResponse.json({ chapters, provider })
    }

    return NextResponse.json({ error: 'Invalid type' }, { status: 400 })
  } catch (e: any) {
    console.error('[AI]', e)
    return NextResponse.json({ error: e.message || 'Generation failed' }, { status: 500 })
  }
}
