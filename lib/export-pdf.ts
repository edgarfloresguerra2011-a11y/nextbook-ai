import { PDFDocument, StandardFonts, rgb, PDFFont } from "pdf-lib";

interface Chapter { title: string; content: string }
interface BookData { title: string; author: string; description?: string; chapters: Chapter[]; platform?: string; fontFamily?: string; fontSize?: number; lineSpacing?: number }

function stripHtml(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<\/h[1-6]>/gi, "\n\n")
    .replace(/<\/li>/gi, "\n")
    .replace(/<li>/gi, "  • ")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ")
    .replace(/\n{3,}/g, "\n\n").trim();
}

function wrapWords(text: string, font: PDFFont, fontSize: number, maxWidth: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    try {
      if (font.widthOfTextAtSize(test, fontSize) <= maxWidth) { current = test; }
      else { if (current) lines.push(current); current = word; }
    } catch { current = test; }
  }
  if (current) lines.push(current);
  return lines;
}

// Platform-specific page sizes and margins
const PLATFORM_SETTINGS: Record<string, { W: number; H: number; marginL: number; marginR: number; marginT: number; marginB: number }> = {
  "Amazon KDP": { W: 514, H: 792, marginL: 76, marginR: 54, marginT: 72, marginB: 72 }, // 5.5x11 Kindle
  "Gumroad":    { W: 595, H: 842, marginL: 70, marginR: 70, marginT: 80, marginB: 60 }, // A4
  "Hotmart":    { W: 595, H: 842, marginL: 65, marginR: 65, marginT: 75, marginB: 65 }, // A4
  "General":    { W: 595, H: 842, marginL: 70, marginR: 70, marginT: 80, marginB: 60 },
};

export async function exportToPDF(book: BookData): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(book.title);
  pdfDoc.setAuthor(book.author);

  const platform = book.platform || "General";
  const s = PLATFORM_SETTINGS[platform] || PLATFORM_SETTINGS["General"];
  const { W, H, marginL, marginR, marginT, marginB } = s;
  const bodyW = W - marginL - marginR;

  const titleFont   = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const bodyFont    = await pdfDoc.embedFont(StandardFonts.TimesRoman);
  const headingFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const boldFont    = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const bodySize = book.fontSize || 11;
  const lineH    = (book.lineSpacing || 1.6) * bodySize;

  // ---- COVER PAGE ----
  let page = pdfDoc.addPage([W, H]);
  page.drawRectangle({ x: 0, y: 0, width: W, height: H, color: rgb(0.05, 0.05, 0.15) });
  page.drawRectangle({ x: 30, y: 30, width: W - 60, height: H - 60, borderColor: rgb(0.85, 0.72, 0.25), borderWidth: 1.5 });
  // Accent bar
  page.drawRectangle({ x: 0, y: H * 0.35, width: W, height: 4, color: rgb(0.85, 0.72, 0.25) });

  // Title
  const maxTitle = Math.floor(bodyW / 18);
  const titleWords = book.title.split(" ");
  const titleLines: string[] = [];
  let tl = "";
  for (const w of titleWords) {
    if ((tl + " " + w).trim().length <= maxTitle) tl = (tl + " " + w).trim();
    else { titleLines.push(tl); tl = w; }
  }
  if (tl) titleLines.push(tl);

  let ty = H * 0.6 + (titleLines.length * 36) / 2;
  for (const line of titleLines) {
    const tw = titleFont.widthOfTextAtSize(line, 32);
    page.drawText(line, { x: (W - tw) / 2, y: ty, size: 32, font: titleFont, color: rgb(1, 1, 1) });
    ty -= 42;
  }

  // Author
  const aw = bodyFont.widthOfTextAtSize(`by ${book.author}`, 14);
  page.drawText(`by ${book.author}`, { x: (W - aw) / 2, y: ty - 16, size: 14, font: bodyFont, color: rgb(0.85, 0.72, 0.25) });

  // Platform badge
  const badge = platform;
  const bw = bodyFont.widthOfTextAtSize(badge, 9);
  page.drawRectangle({ x: W - bw - 20, y: 38, width: bw + 12, height: 14, color: rgb(0.85, 0.72, 0.25) });
  page.drawText(badge, { x: W - bw - 14, y: 42, size: 9, font: bodyFont, color: rgb(0, 0, 0) });

  // ---- TABLE OF CONTENTS ----
  page = pdfDoc.addPage([W, H]);
  let y = H - marginT;
  const tocTitle = "Table of Contents";
  const tocTW = headingFont.widthOfTextAtSize(tocTitle, 20);
  page.drawText(tocTitle, { x: (W - tocTW) / 2, y, size: 20, font: headingFont, color: rgb(0.05, 0.05, 0.15) });
  y -= 36;
  page.drawLine({ start: { x: marginL, y }, end: { x: W - marginR, y }, thickness: 0.5, color: rgb(0.8, 0.7, 0.2) });
  y -= 20;

  book.chapters.forEach((ch, i) => {
    if (y < marginB) { page = pdfDoc.addPage([W, H]); y = H - marginT; }
    const num = `${i + 1}`;
    const dots = ".".repeat(Math.max(2, 60 - ch.title.length - num.length));
    page.drawText(`${num}. ${ch.title}`, { x: marginL, y, size: 11, font: bodyFont, color: rgb(0.2, 0.2, 0.2) });
    y -= lineH;
  });

  // ---- CHAPTERS ----
  let pageNum = 3;
  for (let ci = 0; ci < book.chapters.length; ci++) {
    const ch = book.chapters[ci];
    page = pdfDoc.addPage([W, H]);
    y = H - marginT;
    pageNum++;

    // Chapter heading
    page.drawRectangle({ x: marginL - 10, y: y - 8, width: W - marginL - marginR + 20, height: 38, color: rgb(0.05, 0.05, 0.15) });
    const chapterLabel = `Chapter ${ci + 1}`;
    page.drawText(chapterLabel, { x: marginL, y: y + 14, size: 9, font: bodyFont, color: rgb(0.85, 0.72, 0.25) });
    y -= 6;

    // Chapter title (wrapped)
    const chLines = wrapWords(ch.title, headingFont, 18, bodyW);
    for (const line of chLines) {
      page.drawText(line, { x: marginL, y, size: 18, font: headingFont, color: rgb(1, 1, 1) });
      y -= 24;
    }
    y -= 20;

    // Body
    const paragraphs = ch.content.split("\n\n");

    for (const para of paragraphs) {
      if (!para.trim()) continue;

      // ---- IMAGE DETECTION ----
      if (para.includes("<img")) {
        const imgMatch = para.match(/src="([^">]+)"/);
        if (imgMatch) {
          try {
            const imgUrl = imgMatch[1];
            const imgRes = await fetch(imgUrl);
            const imgBytes = await imgRes.arrayBuffer();
            const isPng = imgUrl.toLowerCase().includes(".png");
            const img = isPng ? await pdfDoc.embedPng(imgBytes) : await pdfDoc.embedJpg(imgBytes);
            
            const imgW = bodyW;
            const imgH = (img.height / img.width) * imgW;

            if (y - imgH < marginB + 40) {
              page = pdfDoc.addPage([W, H]);
              y = H - marginT;
            }

            page.drawImage(img, { x: marginL, y: y - imgH, width: imgW, height: imgH });
            y -= (imgH + 20);
          } catch (e) {
            console.error("PDF Image Embed Failed:", e);
          }
        }
        continue;
      }

      const plain = stripHtml(para);
      if (!plain.trim()) continue;

      // Detect heading-style (all caps or starts with #)
      const isHeading = para.startsWith("##") || para.startsWith("#") || para.includes("<h2>") || para.includes("<h1>");
      const paraText = plain.replace(/^#+\s*/, "").trim();

      if (isHeading) {
        y -= 8;
        if (y < marginB + 40) { page = pdfDoc.addPage([W, H]); y = H - marginT; }
        const hlines = wrapWords(paraText, headingFont, 14, bodyW);
        for (const line of hlines) {
          page.drawText(line, { x: marginL, y, size: 14, font: headingFont, color: rgb(0.05, 0.05, 0.25) });
          y -= 20;
        }
        y -= 4;
      } else {
        // Normal paragraph
        const rawLines = paraText.split("\n");
        for (const rawLine of rawLines) {
          if (!rawLine.trim()) { y -= 8; continue; }
          const wrapped = wrapWords(rawLine, bodyFont, bodySize, bodyW);
          for (const line of wrapped) {
            if (y < marginB) {
              const pn = String(pageNum);
              const pnw = bodyFont.widthOfTextAtSize(pn, 9);
              page.drawText(pn, { x: (W - pnw) / 2, y: marginB - 14, size: 9, font: bodyFont, color: rgb(0.5, 0.5, 0.5) });
              page = pdfDoc.addPage([W, H]);
              y = H - marginT;
              pageNum++;
            }
            const font = rawLine.startsWith("  •") ? boldFont : bodyFont;
            page.drawText(line, { x: marginL, y, size: bodySize, font, color: rgb(0.1, 0.1, 0.1) });
            y -= lineH;
          }
        }
        y -= 8;
      }
    }

    // Page number
    const pn = String(pageNum);
    const pnw = bodyFont.widthOfTextAtSize(pn, 9);
    page.drawText(pn, { x: (W - pnw) / 2, y: marginB - 14, size: 9, font: bodyFont, color: rgb(0.5, 0.5, 0.5) });
  }

  return pdfDoc.save();
}
