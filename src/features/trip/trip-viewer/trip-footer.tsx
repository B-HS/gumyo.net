import type { FC } from 'react'

export type TripFooterProps = {
    footerNote: string | null
}

export const TripFooter: FC<TripFooterProps> = ({ footerNote }) => {
    if (!footerNote) return null

    return (
        <footer className='border-t border-border bg-card px-3.5 py-3 text-xs leading-relaxed wrap-anywhere text-muted-foreground'>
            {footerNote}
        </footer>
    )
}
