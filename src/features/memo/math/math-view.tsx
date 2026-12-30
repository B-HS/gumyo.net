import 'katex/dist/katex.min.css'
import katex from 'katex'
import type { FC } from 'react'

type MathViewProps = { latex: string; isBlock?: boolean }

const MAX_EXPAND = 200
const MAX_SIZE_EM = 40

/** A formula as mathematicians write it. A mistake in it shows the letters instead. */
export const MathView: FC<MathViewProps> = ({ latex, isBlock = false }) => {
    const html = katex.renderToString(latex, {
        displayMode: isBlock,
        throwOnError: false,
        errorColor: 'var(--sp-destructive)',
        strict: 'ignore',
        trust: false,
        maxExpand: MAX_EXPAND,
        maxSize: MAX_SIZE_EM,
    })
    const Tag = isBlock ? 'div' : 'span'
    return <Tag dangerouslySetInnerHTML={{ __html: html }} />
}
