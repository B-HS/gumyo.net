import type { FC, PropsWithChildren, ReactNode } from 'react'
import { Typography } from '@sharpening/core/components/typography'

export type FeatureCellProps = PropsWithChildren<{ marker?: ReactNode; title: string; description?: string; headingTag?: 'h2' | 'h3' }>

export const FeatureCell: FC<FeatureCellProps> = ({ marker, title, description, headingTag: HeadingTag = 'h3', children }) => (
    <div data-slot='feature-cell' className='flex min-w-0 flex-col gap-2'>
        {marker ? (
            <span aria-hidden='true' className='flex font-mono text-2xs text-muted-foreground tabular-nums [&_svg]:size-3.5'>
                {marker}
            </span>
        ) : null}
        <Typography asChild variant='h3'>
            <HeadingTag>{title}</HeadingTag>
        </Typography>
        {description ? (
            <Typography variant='body' className='text-muted-foreground'>
                {description}
            </Typography>
        ) : null}
        {children}
    </div>
)
