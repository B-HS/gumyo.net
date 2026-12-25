import { useId, type FC, type PropsWithChildren, type ReactNode } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { SectionBar, type SectionBarProps } from '@shared/ui/section-bar'

export type SectionProps = PropsWithChildren<
    Omit<SectionBarProps, 'titleId' | 'className'> & {
        id?: string
        lang?: string
        foot?: ReactNode
        className?: string
        contentClassName?: string
    }
>

export const Section: FC<SectionProps> = ({ id, lang, foot, className, contentClassName, children, ...sectionBarProps }) => {
    const titleId = useId()

    return (
        <section
            id={id}
            data-slot='section'
            aria-labelledby={titleId}
            className={cn('flex min-w-0 flex-col border-b border-border bg-card last:border-b-0', className)}>
            <SectionBar {...sectionBarProps} titleId={titleId} />
            <div data-slot='section-content' lang={lang} className={cn('flex min-h-0 min-w-0 flex-1 flex-col', contentClassName)}>
                {children}
            </div>
            {foot}
        </section>
    )
}
