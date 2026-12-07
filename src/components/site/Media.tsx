
const EMBED = /^!\[([^\]]*)\]\(((?:\/media\/|https:\/\/)[^\s)]+)\)$/

/** Reads a "![description](/media/file.ext)" line from an article body. */
export function parseEmbed(line: string) {
  const match = EMBED.exec(line.trim())
  return match ? { alt: match[1], src: match[2] } : null
}

export function MediaEmbed({ src, alt }: { src: string; alt: string }) {
  const box = 'mt-5 w-full rounded-xl border border-border'
  if (/\.(mp4|webm)$/i.test(src)) return <video className={box} src={src} controls preload="metadata" aria-label={alt} />
  if (/\.mp3$/i.test(src)) return <audio className="mt-5 w-full" src={src} controls preload="metadata" aria-label={alt} />
  if (/\.pdf$/i.test(src))
    return (
      <a className="mt-4 inline-block font-medium text-primary underline" href={src} target="_blank" rel="noreferrer">
        {alt || 'Open PDF'}
      </a>
    )
  return <img className={box} src={src} alt={alt} loading="lazy" />
}

/** Thumbnail laid over the gradient placeholder on cards; renders nothing without an image. */
export function CoverImage({ src }: { src?: string }) {
  return src ? <img src={src} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" /> : null
}
