'use client'

import { Copy, FilePlus2, TextCursorInput } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC, MouseEvent, ReactNode } from 'react'
import { Bubble } from '@sharpening/core/components/bubble'
import { linkCitations, readCitation } from '@entities/memo/ask/answer-text'
import type { AskMessage, AskSource } from '@entities/memo/ask/ask.schema'
import { AiChatMarkdown } from '@features/ai-chat/ai-chat-markdown'
import { stripMarkdownImages } from '@features/ai-chat/strip-markdown-images'
import { SourceList } from '@features/memo/ask/source-list'
import { copyText } from '@shared/lib/copy-text'
import { BusyButton } from '@shared/ui/busy-button'

type AskAnswerProps = {
    content: string
    sources: readonly AskSource[]
    usedVectors: AskMessage['usedVectors']
    coverage: AskMessage['coverage']
    onSourceOpen: (source: AskSource) => void
    /** Left out while the answer is still being written. */
    actions?: { isBusy: boolean; onSave: () => void; onInsert?: () => void }
}

const MARKDOWN_CLASS = [
    'min-w-0 gap-2 text-xs [&>*]:mt-0 [&_ol]:text-xs [&_p]:text-xs [&_ul]:text-xs',
    '[&_:is(h1,h2,h3)]:text-sm [&_:is(h4,h5,h6)]:text-xs [&_:is(h1,h2,h3,h4,h5,h6)]:mt-3 [&_:is(h1,h2,h3,h4,h5,h6)>a]:hidden',
    '[&_a[href^="#memo-source-"]]:mx-0.5 [&_a[href^="#memo-source-"]]:inline-flex [&_a[href^="#memo-source-"]]:h-4.5 [&_a[href^="#memo-source-"]]:min-w-4.5',
    '[&_a[href^="#memo-source-"]]:items-center [&_a[href^="#memo-source-"]]:justify-center [&_a[href^="#memo-source-"]]:rounded-[var(--sp-radius-control)]',
    '[&_a[href^="#memo-source-"]]:border [&_a[href^="#memo-source-"]]:border-border [&_a[href^="#memo-source-"]]:bg-muted [&_a[href^="#memo-source-"]]:px-1',
    '[&_a[href^="#memo-source-"]]:align-middle [&_a[href^="#memo-source-"]]:font-mono [&_a[href^="#memo-source-"]]:text-2xs [&_a[href^="#memo-source-"]]:no-underline',
    '[&_a[href^="#memo-source-"]]:hover:border-foreground',
].join(' ')
const ACTION_CLASS = 'px-2 text-2xs text-muted-foreground hover:text-foreground'

/** An answer below the memos that it is from. A press on a number in it opens that memo. */
export const AskAnswer: FC<AskAnswerProps> = ({ content, sources, usedVectors, coverage, onSourceOpen, actions }) => {
    const t = useTranslations('memo')

    const isPlain = coverage !== 'whole' && usedVectors === false && sources.length > 0
    const note = coverage === 'cut' ? t('askCut') : isPlain ? t('askPlain') : null

    const handleClick = (event: MouseEvent) => {
        const link = event.target instanceof Element ? event.target.closest('a') : null
        const number = readCitation(link?.getAttribute('href') ?? null)
        if (number === null) return

        event.preventDefault()
        const source = sources.find((other) => other.number === number)
        if (source !== undefined && source.pageTitle !== null) onSourceOpen(source)
    }

    const renderAction = (label: string, icon: ReactNode, onClick: () => void) => (
        <BusyButton variant='ghost' size='xs' icon={icon} isBusy={false} disabled={actions?.isBusy} onClick={onClick} className={ACTION_CLASS}>
            {label}
        </BusyButton>
    )

    return (
        <div data-slot='ask-answer' className='flex min-w-0 flex-col items-stretch gap-2'>
            {note === null ? null : <p className='text-2xs leading-4 text-muted-foreground'>{note}</p>}
            {sources.length > 0 ? <SourceList sources={sources} onOpen={onSourceOpen} /> : null}
            {content === '' ? null : (
                <div onClickCapture={handleClick} className='flex min-w-0'>
                    <Bubble roleVariant='assistant' className='max-w-[min(95%,40rem)] min-w-0 wrap-anywhere'>
                        <span className='sr-only'>{t('askAnswer')}</span>
                        <AiChatMarkdown
                            content={linkCitations(stripMarkdownImages(content), sources)}
                            labels={{ checked: t('askChecked'), unchecked: t('askUnchecked') }}
                            className={MARKDOWN_CLASS}
                        />
                    </Bubble>
                </div>
            )}
            {actions === undefined ? null : (
                <div className='-mt-1 flex flex-wrap items-center'>
                    {renderAction(
                        t('askCopy'),
                        <Copy aria-hidden='true' />,
                        () => void copyText(content, { success: t('askCopied'), error: t('askCopyFailed') }),
                    )}
                    {renderAction(t('askSave'), <FilePlus2 aria-hidden='true' />, actions.onSave)}
                    {actions.onInsert === undefined ? null : renderAction(t('askInsert'), <TextCursorInput aria-hidden='true' />, actions.onInsert)}
                </div>
            )}
        </div>
    )
}
