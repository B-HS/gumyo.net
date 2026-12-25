import { useId, type FC, type PropsWithChildren, type ReactNode } from 'react'
import { cn } from '@sharpening/core/lib/cn'

export type EditorSectionProps = PropsWithChildren<{ title: string; note?: ReactNode; className?: string }>

/**
 * Group of fields. From 1024px its name is on the left, below that above the fields.
 */
export const EditorSection: FC<EditorSectionProps> = ({ title, note, className, children }) => {
    const titleId = useId()

    return (
        <section
            data-slot='editor-section'
            aria-labelledby={titleId}
            className={cn('flex min-w-0 shrink-0 flex-col border-b border-border bg-card lg:flex-row', className)}>
            <div className='flex h-9 shrink-0 items-center justify-between gap-2 border-b border-border px-3.5 lg:h-auto lg:w-36 lg:flex-col lg:items-start lg:justify-start lg:gap-1.5 lg:border-e lg:border-b-0 lg:bg-background lg:pt-4'>
                <h2 id={titleId} className='text-xs leading-4 font-semibold text-foreground'>
                    {title}
                </h2>
                {note ? <div className='text-2xs leading-4 text-muted-foreground tabular-nums'>{note}</div> : null}
            </div>
            <div className='@container flex min-w-0 flex-1 flex-col gap-4 p-3.5 lg:p-4'>{children}</div>
        </section>
    )
}
