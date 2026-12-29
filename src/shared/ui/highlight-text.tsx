import { type FC, Fragment } from 'react'

type HighlightTextProps = {
    text: string
    query?: string
}

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Marks every word of `query` in the text. */
export const HighlightText: FC<HighlightTextProps> = ({ text, query }) => {
    const terms = (query ?? '').trim().split(/\s+/).filter(Boolean)
    if (terms.length === 0) return text

    const lowerTerms = new Set(terms.map((term) => term.toLowerCase()))
    const pattern = new RegExp(`(${terms.map(escapeRegExp).join('|')})`, 'gi')
    const segments = text.split(pattern)

    return (
        <>
            {segments.map((segment, index) =>
                segment && lowerTerms.has(segment.toLowerCase()) ? (
                    <mark key={index} className='bg-signal/20 text-inherit'>
                        {segment}
                    </mark>
                ) : (
                    <Fragment key={index}>{segment}</Fragment>
                ),
            )}
        </>
    )
}
