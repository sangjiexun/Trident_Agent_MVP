import { marked } from 'marked'
import DOMPurify from 'dompurify'

function escapeHtml(value: string): string {
  return value.replace(
    /[&<>"']/g,
    (character) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character] ||
      character,
  )
}

export function renderSafeMarkdown(value: string): string {
  if (!import.meta.client) return `<p>${escapeHtml(value).replace(/\n/g, '<br>')}</p>`
  return DOMPurify.sanitize(marked.parse(value, { async: false }) as string, {
    USE_PROFILES: { html: true },
  })
}
