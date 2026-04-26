import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function wordCount(html: string): number {
  const text = html.replace(/<[^>]+>/g, ' ')
  return text.trim().split(/\s+/).filter(Boolean).length
}

export function readingTime(words: number): string {
  const mins = Math.ceil(words / 200)
  return mins < 60 ? `${mins} min` : `${Math.floor(mins / 60)}h ${mins % 60}m`
}

export function formatDate(date: Date | string): string {
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
  })
}
