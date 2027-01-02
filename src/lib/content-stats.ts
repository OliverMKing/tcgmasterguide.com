export interface ContentStats {
  words: number
  videos: number
}

// Count the written words and embedded videos in a guide's markdown.
// Decklists, video blocks, images, and visibility markers are not counted as words.
export function getContentStats(markdown: string): ContentStats {
  const videos = markdown.match(/^[ \t]*```(?:youtube|twitch)\b/gm)?.length ?? 0

  const prose = markdown
    .replace(/^[ \t]*```[\s\S]*?^[ \t]*```[ \t]*$/gm, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')

  // A word has at least one letter or digit, so bullets and heading marks are skipped.
  const words = prose.split(/\s+/).filter((token) => /[\p{L}\p{N}]/u.test(token)).length

  return { words, videos }
}
