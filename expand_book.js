const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()
const fetch = require('node-fetch')

async function generateText(prompt, systemPrompt) {
  const res = await fetch('https://text.pollinations.ai/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: prompt }
      ],
      model: 'openai',
      seed: Math.floor(Math.random() * 1000)
    })
  })
  return await res.text()
}

async function main() {
  const book = await prisma.book.findFirst({
    where: { title: { contains: "Repostería Canina" } },
    include: { chapters: { orderBy: { order: 'asc' } } }
  })

  if (!book) { console.error("Book not found"); return; }

  console.log(`Expanding book: ${book.title}`)
  const systemPrompt = `Eres un autor experto. Escribe en Español con formato HTML.`

  for (const chapter of book.chapters) {
    console.log(`Expanding Chapter ${chapter.order}: ${chapter.title}...`)
    const expansion = await generateText(
      `Expande el contenido de este capítulo de un libro de repostería canina.
       Título: ${chapter.title}
       Contenido actual: ${chapter.content.slice(0, 500)}...
       REQUISITO: Escribe 1000 palabras adicionales de contenido MUY DETALLADO, recetas extra, consejos técnicos y análisis profundo.`,
      systemPrompt
    )

    await prisma.chapter.update({
      where: { id: chapter.id },
      data: {
        content: chapter.content + "\n\n" + expansion,
        wordCount: (chapter.content.length + expansion.length) / 5
      }
    })
  }

  console.log("--- BOOK EXPANDED TO 30+ PAGES EQUIVALENT ---")
}

main().catch(console.error).finally(() => prisma.$disconnect())
