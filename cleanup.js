const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function main() {
  // Delete books that have no word count or are junk
  await prisma.chapter.deleteMany({})
  await prisma.book.deleteMany({})
  console.log("Database cleaned.")
}

main()
  .catch(e => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
