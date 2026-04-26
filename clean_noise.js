const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function main() {
  const chapters = await prisma.chapter.findMany()
  for (const ch of chapters) {
    let clean = ch.content
    // Remove markdown blocks
    clean = clean.replace(/```html/g, "").replace(/```/g, "")
    // Remove JSON parts if any (regex to find { ... })
    // Actually, just looking for common AI noise
    
    if (clean !== ch.content) {
      await prisma.chapter.update({
        where: { id: ch.id },
        data: { content: clean.trim() }
      })
      console.log(`Cleaned Chapter: ${ch.title}`)
    }
  }
}

main().catch(console.error).finally(() => prisma.$disconnect())
