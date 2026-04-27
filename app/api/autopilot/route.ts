import { NextRequest, NextResponse } from "next/server";
import { generateText } from "@/lib/ai";
import { prisma } from "@/lib/prisma";
import { YoutubeTranscript } from "youtube-transcript";

const PLATFORM_PROMPTS: Record<string, string> = {
  "Amazon KDP": "Optimize for Amazon KDP. Use keywords in headings. Structure for Kindle readers. Include SEO-friendly chapter titles.",
  "Gumroad": "Optimize for Gumroad buyers. Focus on immediate value and practical results. Strong hook and actionable content.",
  "Hotmart": "Optimize for Hotmart (Latin American market). Include Spanish-friendly terminology. Focus on income generation and quick wins.",
  "General": "Write for a broad audience. Balance depth and accessibility.",
};

export async function POST(req: NextRequest) {
  try {
    const { niche, sourceType = "niche", youtubeUrls, platform = "Gumroad", language = "en", numChapters = 8, createBook = false } = await req.json();
    if (sourceType === "niche" && !niche) return NextResponse.json({ error: "Niche required" }, { status: 400 });
    if (sourceType === "youtube" && !youtubeUrls) return NextResponse.json({ error: "YouTube URLs required" }, { status: 400 });

    const platformGuide = PLATFORM_PROMPTS[platform] || PLATFORM_PROMPTS["General"];
    const lang = language === "es" ? "Spanish" : "English";

    let aggregatedTranscript = "";
    if (sourceType === "youtube" && youtubeUrls) {
      const urls = youtubeUrls.split(/[\s,]+/).filter(Boolean);
      for (const url of urls) {
        try {
          const transcript = await YoutubeTranscript.fetchTranscript(url);
          aggregatedTranscript += `\n\n--- Transcript for ${url} ---\n`;
          aggregatedTranscript += transcript.map(t => t.text).join(' ').substring(0, 5000); // limit to 5000 chars to avoid token limits
        } catch (e) {
          console.warn("[Autopilot] Failed to fetch transcript for", url, e);
        }
      }
    }

    // Step 1: Generate book concept
    const baseConceptPrompt = sourceType === "youtube" 
      ? `Based on these YouTube video transcripts: "${aggregatedTranscript}", create an ebook concept. Extract the core value, pain points, and actionable steps. Use the PAS (Problem-Agitation-Solution) framework.`
      : `For the niche "${niche}", create an ebook concept:`;

    const { text: conceptText } = await generateText({
      systemPrompt: `You are a bestselling ebook strategist. Write in ${lang}. ${platformGuide}`,
      prompt: `${baseConceptPrompt}
Return ONLY JSON: {"title":"...","subtitle":"...","targetAudience":"...","uniqueAngle":"...","estimatedPrice":0}
No markdown, just JSON.`,
      maxTokens: 512,
      temperature: 0.8,
    });

    let concept: any = {};
    const fallbackTitle = sourceType === "youtube" ? "The YouTube Extraction Guide" : `The Ultimate Guide to ${niche}`;
    try {
      const match = conceptText.match(/\{[\s\S]*\}/);
      concept = match ? JSON.parse(match[0]) : { title: fallbackTitle, subtitle: "A Complete Handbook", targetAudience: "Beginners", uniqueAngle: "Step-by-step approach", estimatedPrice: 17 };
    } catch { concept = { title: fallbackTitle, subtitle: "A Complete Handbook", targetAudience: "Beginners", uniqueAngle: "Step-by-step approach", estimatedPrice: 17 }; }

    // Step 2: Generate outline
    const { text: outlineText, provider } = await generateText({
      systemPrompt: `You are a professional ebook author. Write in ${lang}. ${platformGuide}`,
      prompt: `Create a ${numChapters}-chapter outline for "${concept.title}".
Target audience: ${concept.targetAudience}
Unique angle: ${concept.uniqueAngle}
${aggregatedTranscript ? `Reference this extracted transcript material: ${aggregatedTranscript.substring(0, 2000)}` : ''}
Return ONLY JSON array: [{"title":"...","summary":"...","keyPoints":["...","..."]}]
No markdown code blocks, just the raw array.`,
      maxTokens: 2048,
      temperature: 0.7,
    });

    let chapters: any[] = [];
    try {
      const cleanText = outlineText.replace(/```json/g, "").replace(/```/g, "").trim();
      const match = cleanText.match(/\[[\s\S]*\]/);
      chapters = match ? JSON.parse(match[0]) : [];
    } catch { 
      console.warn("[Autopilot] JSON parse failed, using fallback chapters");
      chapters = []; 
    }

    if (chapters.length === 0) {
      for (let i = 1; i <= numChapters; i++) {
        chapters.push({
          title: `Chapter ${i}: Exploring ${niche || 'the topic'}`,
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
          description: concept.subtitle || `Comprehensive guide for ${niche || 'the topic'}`,
          author: "AI Expert",
          genre: "Non-Fiction",
          language: language,
          status: "draft",
        },
      });
      
      // Step 3: Generate content for ALL chapters
      for (let i = 0; i < chapters.length; i++) {
        const chapPrompt = `
          Write chapter ${i + 1} of the book "${concept.title}".
          Chapter Title: ${chapters[i].title}
          Context: ${chapters[i].summary}
          ${sourceType === "youtube" ? `Source Material: ${aggregatedTranscript?.substring(0, 3000)}` : ""}

          DIAGRAMMING RULES (CRITICAL):
          - Use <h1> for the chapter title.
          - Use the PAS (Problem, Agitation, Solution) formula.
          - CREATE VISUAL STRUCTURES: Use <table> tags with background-colors and padding to simulate "Bento Grid" boxes for key tips or steps.
          - Use <blockquote> for emphasis.
          - Use <ul> with meaningful emojis for checklists.
          - Make it look like a high-ticket $97 digital guide, not a blog post.
          - Language: ${lang}.
          - Return ONLY the HTML body content (no <html> or <body> tags, no markdown code blocks).
        `;

        const { text: chapterContent } = await generateText({
          systemPrompt: `You are a world-class editorial designer and content creator. You specialize in "Executable Systems" and high-conversion ebooks. Every chapter must be visually stunning and perfectly diagrammed using semantic HTML.`,
          prompt: chapPrompt,
          maxTokens: 2500,
        });

        // Clean any markdown formatting the AI might have added
        const cleanChapterContent = chapterContent
          .replace(/```html/gi, "")
          .replace(/```/g, "")
          .trim();

        await prisma.chapter.create({
          data: { 
            title: chapters[i].title, 
            order: i + 1, 
            bookId: book.id, 
            content: cleanChapterContent,
            wordCount: cleanChapterContent.length / 5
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
