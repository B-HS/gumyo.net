'use client'

import { useEffect } from 'react'

const PREFIX = { resume: 'RESUME', cv: 'CV' } as const

type PrintedDocument = { type: keyof typeof PREFIX; data: { name: string } }

const createTitle = ({ type, data }: PrintedDocument) => {
    const name = data.name.replace(/\s/g, '')
    return name === '' ? PREFIX[type] : `${PREFIX[type]}_${name}`
}

/**
 * Names the browser tab after the document, because a browser takes that name for the file when the page is saved as PDF.
 * The earlier title comes back when the screen closes, unless the next screen has set its own.
 */
export const usePrintDocumentTitle = (printed: PrintedDocument | undefined) => {
    const title = printed === undefined ? null : createTitle(printed)

    useEffect(() => {
        if (title === null) return

        const previousTitle = document.title
        document.title = title
        return () => {
            if (document.title === title) document.title = previousTitle
        }
    }, [title])
}
