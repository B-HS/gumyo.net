import type { FC } from 'react'
import { readCodeLanguage } from '@entities/memo/body/code-language'
import { highlightCode } from '@features/memo/code/highlight-code'

/** A code in colors that nobody writes in. */
export const CodeView: FC<{ code: string; language: unknown }> = ({ code, language }) =>
    highlightCode(code, readCodeLanguage(language)).map(({ text, kind }, index) =>
        kind === null ? (
            text
        ) : (
            <span key={index} className={kind}>
                {text}
            </span>
        ),
    )
