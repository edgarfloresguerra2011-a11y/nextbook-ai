// AI provider with Ollama-first, Anthropic fallback, offline prompt mode

export type AIModel = 'deepseek' | 'ollama' | 'anthropic' | 'free-web' | 'offline'

interface GenerateOptions {
  prompt: string
  systemPrompt?: string
  maxTokens?: number
  temperature?: number
}

async function generateWithDeepseek(opts: GenerateOptions): Promise<string> {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey || apiKey.includes('sk-')) {
    // If it's the raw key or exists, use it. If it's missing, this will fail gracefully.
  }
  const res = await fetch('https://api.deepseek.com/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'deepseek-chat',
      messages: [
        { role: 'system', content: opts.systemPrompt || 'You are a professional ebook writer.' },
        { role: 'user', content: opts.prompt }
      ],
      max_tokens: opts.maxTokens ?? 4096,
      temperature: opts.temperature ?? 0.7,
    }),
    signal: AbortSignal.timeout(60000)
  });

  if (!res.ok) throw new Error(`DeepSeek error: ${res.status} ${await res.text()}`);
  const data = await res.json();
  return data.choices[0].message.content;
}

async function generateWithFreeWeb(opts: GenerateOptions): Promise<string> {
  // Pollinations AI - Free, no key required
  const res = await fetch('https://text.pollinations.ai/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages: [
        { role: 'system', content: opts.systemPrompt || 'You are a professional ebook writer.' },
        { role: 'user', content: opts.prompt }
      ],
      model: 'openai', // Free tier on Pollinations
      seed: Math.floor(Math.random() * 1000)
    }),
    signal: AbortSignal.timeout(60000) // 60 segundos de timeout para evitar que se cuelgue
  })

  if (!res.ok) throw new Error(`Free Web AI error: ${res.status}`)
  const rawText = await res.text()
  try {
    // Pollinations sometimes returns JSON if you POST JSON to it
    const parsed = JSON.parse(rawText)
    if (parsed && typeof parsed === 'object') {
      if (parsed.content) return parsed.content;
      if (parsed.choices && parsed.choices[0]?.message?.content) {
        return parsed.choices[0].message.content;
      }
    }
  } catch (e) {
    // If it's not JSON, it might just be the raw text string
  }
  return rawText
}

async function generateWithOllama(opts: GenerateOptions): Promise<string> {
  const url = process.env.OLLAMA_URL || 'http://localhost:11434'
  const model = process.env.OLLAMA_MODEL || 'gemma4:latest'

  const res = await fetch(`${url}/api/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      prompt: opts.systemPrompt
        ? `${opts.systemPrompt}\n\n${opts.prompt}`
        : opts.prompt,
      stream: false,
      options: {
        temperature: opts.temperature ?? 0.7,
        num_predict: opts.maxTokens ?? 4096,
      },
    }),
    signal: AbortSignal.timeout(120000),
  })

  if (!res.ok) throw new Error(`Ollama error: ${res.status}`)
  const data = await res.json()
  return data.response
}

async function generateWithAnthropic(opts: GenerateOptions): Promise<string> {
  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey || apiKey.includes('your-key')) throw new Error('No Anthropic key')

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: 'claude-3-5-sonnet-20240620',
      max_tokens: opts.maxTokens ?? 4096,
      system: opts.systemPrompt ?? 'You are a professional ebook writer.',
      messages: [{ role: 'user', content: opts.prompt }],
    }),
    signal: AbortSignal.timeout(60000),
  })

  if (!res.ok) throw new Error(`Anthropic error: ${res.status}`)
  const data = await res.json()
  return data.content[0].text
}

export async function generateText(opts: GenerateOptions): Promise<{
  text: string
  provider: AIModel
}> {
  // 1. Try DeepSeek first (Fastest and highest quality text engine)
  try {
    const text = await generateWithDeepseek(opts)
    if (text) return { text, provider: 'deepseek' }
  } catch (e) {
    console.warn('[AI] DeepSeek failed:', e)
  }

  // 2. Try Free Web AI fallback
  try {
    const text = await generateWithFreeWeb(opts)
    if (text) return { text, provider: 'free-web' }
  } catch (e) {
    console.warn('[AI] Free Web AI failed:', e)
  }

  // 2. Try Ollama (local, free)
  try {
    const text = await generateWithOllama(opts)
    return { text, provider: 'ollama' }
  } catch (e) {
    console.warn('[AI] Ollama failed, trying Anthropic:', e)
  }

  // 3. Fallback to Anthropic
  try {
    const text = await generateWithAnthropic(opts)
    return { text, provider: 'anthropic' }
  } catch (e) {
    console.warn('[AI] Anthropic failed, offline mode:', e)
  }

  // 4. Offline: return a placeholder so the user can write manually
  return {
    text: `[AI OFFLINE - Write your content here]\n\nTopic: ${opts.prompt.slice(0, 200)}`,
    provider: 'offline',
  }
}

// Image prompt generator (when no image API available)
export function generateImagePrompt(context: {
  bookTitle: string
  chapterTitle: string
  description: string
}): string {
  return `Midjourney/DALL-E prompt for "${context.bookTitle}" - ${context.chapterTitle}:

"${context.description}, professional book illustration, clean white background, flat design style, 8k quality, centered composition, --ar 4:3 --style raw"

Copy this prompt into:
• Midjourney: discord.gg/midjourney
• DALL-E: chat.openai.com
• Stable Diffusion: via Automatic1111`
}
