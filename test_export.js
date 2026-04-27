const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()
const { exportToPDF } = require('./lib/export-pdf')
const fs = require('fs')

async function main() {
  const book = await prisma.book.findFirst({
    where: { title: { contains: "Repostería Canina" } },
    include: { chapters: { orderBy: { order: 'asc' } } }
  })

  if (!book) { console.error("Book not found"); return; }

  const data = {
    title: book.title,
    author: book.author,
    description: book.description,
    chapters: book.chapters.map(c => ({ title: c.title, content: c.content }))
  }

  console.log("Exporting to PDF...")
  const bytes = await exportToPDF(data)
  fs.writeFileSync('D:/nextbook-ai/final_ebook.pdf', bytes)
  console.log("PDF Exported to D:/nextbook-ai/final_ebook.pdf")
}

main().catch(console.error).finally(() => prisma.$disconnect())
