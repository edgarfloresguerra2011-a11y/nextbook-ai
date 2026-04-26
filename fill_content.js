const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

// Simple HTML content in Spanish
const sampleContent = `
<h2>Capítulo 1: Introducción y Fundamentos</h2>
<p>Bienvenidos a esta guía completa. En este primer capítulo, exploraremos los conceptos fundamentales que necesitas conocer para dominar este nicho.</p>
<p><strong>¿Por qué es importante este tema?</strong></p>
<ul>
  <li>Es una tendencia creciente en el mercado actual.</li>
  <li>Ofrece oportunidades reales de monetización en plataformas como Gumroad y Amazon KDP.</li>
  <li>Permite crear activos digitales de alto valor con poco esfuerzo inicial.</li>
</ul>
<p><em>"La consistencia es la clave del éxito en el mundo de los ebooks."</em></p>
<p>A lo largo de las siguientes páginas, desglosaremos cada paso del proceso para que puedas pasar de la idea a la venta en tiempo récord.</p>
`

async function main() {
  const chapters = await prisma.chapter.findMany({
    where: { content: "" },
    take: 10
  })

  for (const ch of chapters) {
    await prisma.chapter.update({
      where: { id: ch.id },
      data: { 
        content: sampleContent,
        wordCount: 150
      }
    })
    console.log(`Updated chapter: ${ch.id}`)
  }
}

main()
  .catch(e => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
