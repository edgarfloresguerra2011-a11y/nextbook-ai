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
  const niche = "Dog Bakery (Repostería Canina)"
  const lang = "es"
  const systemPrompt = `Eres un autor experto en ebooks de alta calidad. Escribe en Español. Usa formato HTML (<h2>, <p>, <ul>, <li>).`

  console.log("--- STARTING MASTERPIECE GENERATION ---")

  // 1. Create Book
  const book = await prisma.book.create({
    data: {
      title: "Dominando la Repostería Canina: Guía Maestra para un Negocio Rentable",
      description: "Aprende a crear snacks saludables y montar tu propia pastelería para perros desde casa.",
      author: "Nextbook AI Expert",
      genre: "Business / Health",
      language: "es",
      status: "draft"
    }
  })
  console.log(`Book created: ${book.id}`)

  const outline = [
    { title: "Introducción al Mundo de los Snacks Caninos", summary: "Por qué este mercado es una mina de oro en 2025." },
    { title: "Nutrición Canina Básica", summary: "Qué ingredientes son seguros y cuáles evitar." },
    { title: "Equipamiento y Cocina", summary: "Lo que necesitas para empezar sin gastar mucho." },
    { title: "Recetas Estrella: Galletas y Pasteles", summary: "Paso a paso para las recetas más vendidas." },
    { title: "Recetas Especiales: Sin Gluten y Veganas", summary: "Atendiendo a perros con alergias." },
    { title: "Packaging y Presentación", summary: "Cómo hacer que tus productos se vean premium." },
    { title: "Marketing en Instagram y Pinterest", summary: "Estrategias visuales para atraer clientes." },
    { title: "Venta en Gumroad y Etsy", summary: "Cómo digitalizar tu conocimiento o vender físico." },
    { title: "Escalando el Negocio", summary: "De cocina casera a marca reconocida." },
    { title: "Conclusión y Próximos Pasos", summary: "Tu plan de acción para los primeros 30 días." }
  ]

  let totalWords = 0

  for (let i = 0; i < outline.length; i++) {
    const item = outline[i]
    console.log(`Generating Chapter ${i+1}: ${item.title}...`)
    
    const content = await generateText(
      `Escribe el contenido completo del Capítulo ${i+1}: "${item.title}".
       Resumen: ${item.summary}.
       Requisitos: Mínimo 1500 palabras. Usa ejemplos reales, consejos prácticos y formato HTML profesional.`,
      systemPrompt
    )

    // Add a free image prompt as a placeholder/comment
    const imageSeed = Math.floor(Math.random() * 100000)
    const imageUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent("professional dog bakery " + item.title)}?width=1024&height=1024&nologo=true&seed=${imageSeed}`
    
    const fullContent = `<img src="${imageUrl}" alt="${item.title}" style="width:100%; border-radius:12px; margin-bottom:20px;" />\n\n` + content

    await prisma.chapter.create({
      data: {
        title: item.title,
        order: i + 1,
        bookId: book.id,
        content: fullContent,
        wordCount: Math.floor(fullContent.length / 5)
      }
    })
    totalWords += Math.floor(fullContent.length / 5)
    console.log(`Chapter ${i+1} done (~${Math.floor(fullContent.length / 5)} words).`)
  }

  await prisma.book.update({
    where: { id: book.id },
    data: { wordCount: totalWords }
  })

  console.log(`--- MASTERPIECE READY! Total Words: ${totalWords} ---`)
}

main()
  .catch(e => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
