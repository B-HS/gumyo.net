'use client'

import { Toolbar } from 'radix-ui'
import { useEffect, useRef, useState, type FC, type ReactNode } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { BAR_SCROLL_CLASS } from '@shared/ui/bar-cell-class.constant'
import { revealFocusedCell } from '@shared/ui/cell-focus'

export type EditorToolbarProps = { label: string; children: ReactNode; pinned?: ReactNode; className?: string }

export const EditorToolbar: FC<EditorToolbarProps> = ({ label, children, pinned, className }) => {
    const scrollRef = useRef<HTMLDivElement>(null)
    const cellsRef = useRef<HTMLDivElement>(null)
    const [hasOverflow, setHasOverflow] = useState(false)

    useEffect(() => {
        const scrollArea = scrollRef.current
        const cells = cellsRef.current
        if (!scrollArea || !cells) return

        const observer = new ResizeObserver(() => setHasOverflow(scrollArea.scrollWidth > scrollArea.clientWidth))
        observer.observe(scrollArea)
        observer.observe(cells)
        return () => observer.disconnect()
    }, [])

    return (
        <Toolbar.Root
            data-slot='editor-toolbar'
            aria-label={label}
            className={cn('flex h-9 shrink-0 items-stretch border-b border-border bg-muted/30', className)}>
            <div
                ref={scrollRef}
                data-slot='editor-toolbar-scroll'
                onFocus={revealFocusedCell}
                className={cn('flex min-w-0 flex-1', BAR_SCROLL_CLASS)}>
                <div ref={cellsRef} className={cn('flex shrink-0 items-stretch', hasOverflow && '*:last:border-e-0')}>
                    {children}
                </div>
            </div>
            {pinned ? <div className='flex shrink-0 items-stretch'>{pinned}</div> : null}
        </Toolbar.Root>
    )
}
