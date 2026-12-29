'use client'

import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import type { AskSource } from '@entities/memo/ask/ask.schema'

type SourceListProps = { sources: readonly AskSource[]; onOpen: (source: AskSource) => void }

const FIRST_COUNT = 4
const ROW_CLASS = 'flex h-9 w-full items-center gap-2.5 px-3 text-start text-xs leading-normal'

/** The memos that an answer is made from. A press opens one at the part that was used. */
export const SourceList: FC<SourceListProps> = ({ sources, onOpen }) => {
    const [isWhole, setIsWhole] = useState(false)
    const t = useTranslations('memo')

    const shown = isWhole ? sources : sources.slice(0, FIRST_COUNT)
    const restCount = sources.length - shown.length

    const renderContent = ({ number, pageTitle }: AskSource) => (
        <>
            <span className='flex size-4.5 shrink-0 items-center justify-center rounded-[var(--sp-radius-control)] border border-border bg-muted font-mono text-2xs tabular-nums'>
                {number}
            </span>
            <span className='min-w-0 flex-1 truncate'>{pageTitle === null ? t('askSourceGone') : pageTitle.trim() || t('nameless')}</span>
        </>
    )

    return (
        <ul aria-label={t('askSources')} data-slot='ask-sources' className='w-full max-w-160 divide-y divide-border border border-border bg-card'>
            {shown.map((source) => (
                <li key={source.number}>
                    {source.pageTitle === null ? (
                        <span className={`${ROW_CLASS} text-muted-foreground`}>{renderContent(source)}</span>
                    ) : (
                        <button
                            type='button'
                            title={source.quote ?? undefined}
                            onClick={() => onOpen(source)}
                            className={`${ROW_CLASS} outline-none hover:bg-muted/60 focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset`}>
                            {renderContent(source)}
                        </button>
                    )}
                </li>
            ))}
            {restCount > 0 ? (
                <li>
                    <button
                        type='button'
                        onClick={() => setIsWhole(true)}
                        className={`${ROW_CLASS} text-muted-foreground outline-none hover:bg-muted/60 focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset`}>
                        {t('askSourcesRest', { count: restCount })}
                    </button>
                </li>
            ) : null}
        </ul>
    )
}
