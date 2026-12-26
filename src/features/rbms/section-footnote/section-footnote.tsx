import type { FC, PropsWithChildren } from 'react'

/** Explains a whole section. Give it to the `foot` of `Section`, or put it after the last section to explain the page. */
export const SectionFootnote: FC<PropsWithChildren> = ({ children }) => (
    <p
        data-slot='section-footnote'
        className='border-t border-border bg-card px-3.5 py-2.5 text-2xs leading-4 break-keep text-muted-foreground [[data-slot=section]+&]:border-t-0'>
        {children}
    </p>
)
