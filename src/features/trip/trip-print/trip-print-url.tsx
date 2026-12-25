import type { FC } from 'react'
import { isSafeLinkUrl } from '@shared/trip/lib/is-safe-link-url'

export type TripPrintUrlProps = { url: string }

/** Prints the whole address. An address that may not become a link stays plain text. */
export const TripPrintUrl: FC<TripPrintUrlProps> = ({ url }) =>
    isSafeLinkUrl(url) ? (
        <a className='trip-print-url break-all underline decoration-foreground/35 underline-offset-2' href={url}>
            {url}
        </a>
    ) : (
        <span className='trip-print-url break-all'>{url}</span>
    )
