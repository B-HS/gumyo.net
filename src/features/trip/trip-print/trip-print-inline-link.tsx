import type { FC } from 'react'
import { isSafeLinkUrl } from '@shared/trip/lib/is-safe-link-url'

export type TripPrintInlineLinkProps = { url: string; label: string | null }

export const TripPrintInlineLink: FC<TripPrintInlineLinkProps> = ({ url, label }) => {
    const text = label ?? url

    return (
        <span className='inline-flex max-w-full flex-wrap items-baseline gap-x-1'>
            {isSafeLinkUrl(url) ? (
                <a className='break-all underline underline-offset-2' href={url}>
                    {text}
                </a>
            ) : (
                <span className='break-all'>{text}</span>
            )}
            {label && <span className='break-all text-foreground/55'>({url})</span>}
        </span>
    )
}
