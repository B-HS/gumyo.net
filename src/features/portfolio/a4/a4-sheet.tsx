import type { FC, PropsWithChildren } from 'react'
import { cn } from '@sharpening/core/lib/cn'

type A4SheetProps = PropsWithChildren<{ slug: string; className?: string }>

/** One landscape A4 page. `.a4-page` and `.a4-content` in the CSS of the site set its size on the screen and on paper. */
export const A4Sheet: FC<A4SheetProps> = ({ slug, className, children }) => (
    <article data-slug={slug} className='a4-page'>
        <div className={cn('a4-content flex flex-col', className)}>{children}</div>
    </article>
)
