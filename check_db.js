const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function main() {
  const books = await prisma.book.findMany({
    include: { chapters: true }
  })
  console.log(JSON.stringify(books, null, 2))
}

main()
  .catch(e => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
