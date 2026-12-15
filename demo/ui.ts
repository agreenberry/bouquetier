/** A light highlighter for the short snippets on this page: strings, keywords and numbers. */
export function highlight(src: string): string {
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  return src.replace(
    /('[^'\n]*'|"[^"\n]*")|\b(import|from|const|true|false)\b|(?<![\w#-])(\d+(?:\.\d+)?)\b|([^'"]+?)/g,
    (_, s, k, n, rest) =>
      s ? `<span class="tok-s">${esc(s)}</span>`
        : k ? `<span class="tok-k">${k}</span>`
          : n ? `<span class="tok-n">${n}</span>`
            : esc(rest),
  )
}

/** Copy text, and say so on the button for a moment. */
export async function copy(button: HTMLElement, text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text)
    button.textContent = 'copied'
    button.classList.add('done')
  } catch {
    button.textContent = 'press ⌘C'
  }
  setTimeout(() => { button.textContent = 'copy'; button.classList.remove('done') }, 1400)
}

export const newSeed = () => Math.random().toString(36).slice(2, 8)
