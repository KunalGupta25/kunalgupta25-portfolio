'use client'

import { useMemo, useState, type DragEvent } from 'react'
import { ChevronDown, ChevronUp, GripVertical } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { ContentRow, Mutate } from './api'

/** Drag-to-reorder for a list of content rows. Saves the new order as soon as an item is dropped. */
export function useReorder(kind: string, rows: ContentRow[], mutate: Mutate, enabled = true) {
  const [pending, setPending] = useState<string[] | null>(null)
  const [dragging, setDragging] = useState<string | null>(null)
  const [over, setOver] = useState<string | null>(null)

  const ordered = useMemo(() => {
    if (!pending) return rows
    const bySlug = new Map(rows.map((r) => [r.slug, r]))
    const listed = pending.map((s) => bySlug.get(s)).filter((r): r is ContentRow => Boolean(r))
    return [...listed, ...rows.filter((r) => !pending.includes(r.slug))]
  }, [rows, pending])

  const move = async (slug: string, to: number) => {
    const slugs = ordered.map((r) => r.slug)
    const from = slugs.indexOf(slug)
    const target = Math.max(0, Math.min(slugs.length - 1, to))
    if (from < 0 || from === target) return
    slugs.splice(target, 0, slugs.splice(from, 1)[0])
    setPending(slugs)
    await mutate('/api/admin/reorder', 'POST', { kind, slugs }, 'Order saved')
    setPending(null)
  }

  const itemProps = (slug: string) => ({
    onDragOver: (e: DragEvent) => {
      if (!dragging) return
      e.preventDefault()
      setOver(slug)
    },
    onDrop: (e: DragEvent) => {
      e.preventDefault()
      const from = dragging
      setDragging(null)
      setOver(null)
      if (from && from !== slug) void move(from, ordered.findIndex((r) => r.slug === slug))
    },
  })

  const handleProps = (slug: string) => ({
    draggable: true,
    onDragStart: (e: DragEvent) => {
      e.dataTransfer.effectAllowed = 'move'
      e.dataTransfer.setData('text/plain', slug)
      setDragging(slug)
    },
    onDragEnd: () => {
      setDragging(null)
      setOver(null)
    },
  })

  const state = (slug: string) => ({ isDragging: dragging === slug, isOver: over === slug && dragging !== slug })
  return { ordered, enabled, move, itemProps, handleProps, state, index: (slug: string) => ordered.findIndex((r) => r.slug === slug) }
}

export type Reorder = ReturnType<typeof useReorder>

/** The grip a person drags, plus up and down buttons for touch screens and the keyboard. */
export function ReorderHandle({ reorder, slug, title, className }: { reorder: Reorder; slug: string; title: string; className?: string }) {
  if (!reorder.enabled) return null
  const index = reorder.index(slug)
  return (
    <div className={cn('flex items-center gap-0.5 text-muted-foreground', className)}>
      <span
        {...reorder.handleProps(slug)}
        role="img"
        aria-label={`Drag to reorder ${title}`}
        title="Drag to reorder"
        className="flex h-8 w-6 cursor-grab touch-none items-center justify-center rounded hover:bg-muted active:cursor-grabbing"
      >
        <GripVertical className="h-4 w-4" aria-hidden="true" />
      </span>
      <div className="flex flex-col">
        <button type="button" aria-label={`Move ${title} up`} disabled={index <= 0} onClick={() => reorder.move(slug, index - 1)}
          className="flex h-4 w-5 items-center justify-center rounded hover:bg-muted disabled:opacity-30">
          <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <button type="button" aria-label={`Move ${title} down`} disabled={index >= reorder.ordered.length - 1} onClick={() => reorder.move(slug, index + 1)}
          className="flex h-4 w-5 items-center justify-center rounded hover:bg-muted disabled:opacity-30">
          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}

export const dragClass = (s: { isDragging: boolean; isOver: boolean }) =>
  cn(s.isDragging && 'opacity-40', s.isOver && 'ring-2 ring-primary/60')
