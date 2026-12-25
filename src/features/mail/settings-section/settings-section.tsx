import { useId, type FC, type PropsWithChildren, type ReactNode } from 'react'
import { cn } from '@sharpening/core/lib/cn'

type SettingsSectionProps = PropsWithChildren<{
    title: string
    trailing?: ReactNode
    className?: string
}>

export const SettingsSection: FC<SettingsSectionProps> = ({ title, trailing, className, children }) => {
    const headingId = useId()

    return (
        <section aria-labelledby={headingId} className={cn('flex min-w-0 flex-col bg-card', className)}>
            <div className='flex h-10 shrink-0 items-center justify-between gap-2 border-b border-border px-4'>
                <h2 id={headingId} className='min-w-0 truncate text-xs font-semibold text-foreground'>
                    {title}
                </h2>
                {trailing}
            </div>
            {children}
        </section>
    )
}
