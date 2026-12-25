'use client'

import { type FC, type ReactNode, useState } from 'react'
import { ExternalLinkDialog } from '@shared/mail/ui/external-link-dialog'

type AiMarkdownLinkProps = {
    href?: string
    children?: ReactNode
}

/** A link of an answer. It never puts the address in the page before the reader asks for it. Relative addresses have no meaning in an answer, so they stay text. */
export const AiMarkdownLink: FC<AiMarkdownLinkProps> = ({ href, children }) => {
    const [isDialogOpen, setIsDialogOpen] = useState(false)

    if (!href || !URL.canParse(href)) return children

    return (
        <>
            <button
                type='button'
                className='appearance-none text-start font-medium wrap-anywhere text-primary underline'
                onClick={() => setIsDialogOpen(true)}>
                {children}
            </button>
            <ExternalLinkDialog url={isDialogOpen ? href : null} onClose={() => setIsDialogOpen(false)} />
        </>
    )
}
