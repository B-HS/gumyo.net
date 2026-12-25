import type { FC } from 'react'
import { Typography } from '@sharpening/core/components/typography'
import { cn } from '@sharpening/core/lib/cn'

export type LegalListProps = { title?: string; items: readonly { id: string; text: string }[] }

export const LegalList: FC<LegalListProps> = ({ title, items }) => (
    <div data-slot='legal-list' className={cn('flex min-w-0 flex-col gap-2', title && 'pt-2 first:pt-0')}>
        {title ? (
            <Typography asChild variant='h2'>
                <h3>{title}</h3>
            </Typography>
        ) : null}
        <ul className='flex list-disc flex-col gap-1.5 ps-5 marker:text-muted-foreground'>
            {items.map(({ id, text }) => (
                <li key={id}>{text}</li>
            ))}
        </ul>
    </div>
)
