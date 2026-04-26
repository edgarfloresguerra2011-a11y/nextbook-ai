import { NextRequest, NextResponse } from "next/server";
import { generateText } from "@/lib/ai";
import { prisma } from "@/lib/prisma";

const PLATFORM_PROMPTS: Record<string, string> = {
  "Amazon KDP": "Optimize for Amazon KDP. Use keywords in headings. Structure for Kindle readers. Include SEO-friendly chapter titles.",
  "Gumroad": "Optimize for Gumroad buyers. Focus on immediate value and practical results. Strong hook and actionable content.",
  "Hotmart": "Optimize for Hotmart (Latin American market). Include Spanish-friendly terminology. Focus on income generation and quick wins.",
  "General": "Write for a broad audience. Balance depth and accessibility.",
};

export async function POST(req: NextRequest) {
  try {
    const { niche, platform = "Gumroad", language = "en", numChapters = 8, createBook = false } = await req.json();
    if (!niche) return NextResponse.json({ error: "Niche required" }, { status: 400 });

    const platformGuide = PLATFORM_PROMPTS[platform] || PLATFORM_PROMPTS["General"];
    const lang = language === "es" ? "Spanish" : "English";

    // Step 1: Generate book concept
    const { text: conceptText } = await generateText({
      systemPrompt: `You are a bestselling ebook strategist. Write in ${lang}. ${platformGuide}`,
      prompt: `For the niche "${niche}", create an ebook concept:
Return ONLY JSON: {"title":"...","subtitle":"...","targetAudience":"...","uniqueAngle":"...","estimatedPrice":0}
No markdown, just JSON.`,
      maxTokens: 512,
      temperature: 0.8,
    });

    let concept: any = {};
    try {
      const match = conceptText.match(/\{[\s\S]*\}/);
      concept = match ? JSON.parse(match[0]) : { title: `The Ultimate Guide to ${niche}`, subtitle: "A Complete Handbook", targetAudience: "Beginners", uniqueAngle: "Step-by-step approach", estimatedPrice: 27 };
    } catch { concept = { title: `The Ultimate Guide to ${niche}`, subtitle: "A Complete Handbook", targetAudience: "Beginners", uniqueAngle: "Step-by-step approach", estimatedPrice: 27 }; }

    // Step 2: Generate outline
    const { text: outlineText, provider } = await generateText({
      systemPrompt: `You are a professional ebook author. Write in ${lang}. ${platformGuide}`,
      prompt: `Create a ${numChapters}-chapter outline for "${concept.title}".
Target audience: ${concept.targetAudience}
Unique angle: ${concept.uniqueAngle}
Return ONLY JSON array: [{"title":"...","summary":"...","keyPoints":["...","..."]}]
No markdown code blocks, just the raw array.`,
      maxTokens: 2048,
      temperature: 0.7,
    });

    let chapters: any[] = [];
    try {
      // Clean the text from potential markdown markers
      const cleanText = outlineText.replace(/```json/g, "").replace(/```/g, "").trim();
      const match = cleanText.match(/\[[\s\S]*\]/);
      chapters = match ? JSON.parse(match[0]) : [];
    } catch { 
      console.warn("[Autopilot] JSON parse failed, using fallback chapters");
      chapters = []; 
    }

    // Fallback if no chapters generated
    if (chapters.length === 0) {
      for (let i = 1; i <= numChapters; i++) {
        chapters.push({
          title: `Chapter ${i}: Exploring ${niche}`,
          summary: "Introduction to the core concepts of this topic.",
          keyPoints: ["Foundational principles", "Strategic implementation", "Future outlook"]
        });
      }
    }

    // Auto-create book in DB if requested
    let bookId: string | null = null;
    if (createBook) {
      const book = await prisma.book.create({
        data: {
          title: concept.title,
          description: concept.subtitle || `Comprehensive guide for ${niche}`,
          author: "AI Expert",
          genre: "Non-Fiction",
          language: language,
          status: "draft",
        },
      });
      
      // Step 3: Generate first chapter content to avoid "blank" look
      const { text: firstChapterContent } = await generateText({
        systemPrompt: `You are a professional author. Write in ${lang}.`,
        prompt: `Write the first chapter for "${concept.title}".
Title: ${chapters[0].title}
Summary: ${chapters[0].summary}
Requirements: Engaging introduction, 500 words, HTML format.`,
        maxTokens: 2048,
      });

      for (let i = 0; i < chapters.length; i++) {
        await prisma.chapter.create({
          data: { 
            title: chapters[i].title, 
            order: i + 1, 
            bookId: book.id, 
            content: i === 0 ? firstChapterContent : "",
            wordCount: i === 0 ? firstChapterContent.length / 5 : 0
          },
        });
      }
      bookId = book.id;
    }

    return NextResponse.json({ concept, chapters, provider, bookId });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Autopilot failed";
    console.error("[Autopilot]", e);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
