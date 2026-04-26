const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function main() {
  const chapters = await prisma.chapter.findMany()
  for (const ch of chapters) {
    let content = ch.content
    
    // 1. Remove preamble (everything before the first real heading or intro text)
    // Looking for the first occurrence of common start words or tags
    const index = content.search(/<h[1-2]|Chapter|Capítulo|Introducción/i)
    if (index > 20) {
      content = content.slice(index)
    }

    // 2. Remove AI technical suffix
    content = content.replace(/,"tool_calls":\[\].*/g, "")
    content = content.replace(/ok."/g, "")
    
    // 3. Ensure image exists if missing (add a relevant one)
    if (!content.includes("<img")) {
       const imageSeed = Math.floor(Math.random() * 100000)
       const imageUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent("professional dog bakery " + ch.title)}?width=1024&height=1024&nologo=true&seed=${imageSeed}`
       content = `<img src="${imageUrl}" alt="${ch.title}" style="width:100%; border-radius:12px; margin-bottom:20px;" />\n\n` + content
    }

    // 4. Clean up formatting
    content = content.replace(/\\n/g, "\n").replace(/\\"/g, '"')

    await prisma.chapter.update({
      where: { id: ch.id },
      data: { 
        content: content.trim(),
        wordCount: content.length / 5 
      }
    })
    console.log(`Deep cleaned: ${ch.title}`)
  }
}

main().catch(console.error).finally(() => prisma.$disconnect())
