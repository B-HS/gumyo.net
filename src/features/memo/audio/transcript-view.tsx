'use client'

import { useQuery } from '@tanstack/react-query'
import type { Editor } from '@tiptap/core'
import { Copy, Sparkles, TextCursorInput, Users } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { transcriptQueryOptions } from '@entities/memo/file/transcript.query'
import { AiAnswerDialog } from '@features/memo/ai-writing/ai-answer-dialog'
import { readWholeMemo } from '@features/memo/ai-writing/writing-target'
import { formatSoundTime } from '@features/memo/audio/format-sound-time'
import { insertBelowSound } from '@features/memo/audio/insert-below-sound'
import { createMinutesMessages, createSummaryMessages } from '@features/memo/audio/summary-messages'
import { readMarkdownBlocks } from '@features/memo/body-editor/read-markdown-blocks'
import { copyText } from '@shared/lib/copy-text'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { LoadError } from '@shared/ui/load-error'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

type TranscriptViewProps = { fileId: string; name: string; editor: Editor; isMeetingOver: boolean; onSeek: (ms: number) => void }

const SKELETON_COUNT = 3

/** What was heard in a sound. A press on a line plays the sound from there. */
export const TranscriptView: FC<TranscriptViewProps> = ({ fileId, name, editor, isMeetingOver, onSeek }) => {
    const [asked, setAsked] = useState<'summary' | 'minutes' | null>(isMeetingOver ? 'minutes' : null)

    const t = useTranslations('memo')
    const { data: transcript, isError, refetch } = useQuery(transcriptQueryOptions(fileId))

    if (isError)
        return (
            <LoadError
                title={t('transcriptLoadFailed')}
                description={t('publishLoadFailedDescription')}
                retryLabel={t('retry')}
                isActionFitted
                className='border-t border-border'
                onRetry={() => void refetch()}
            />
        )
    if (transcript === undefined) return <ListSkeleton label={t('transcript')} count={SKELETON_COUNT} />
    if (transcript.length === 0)
        return <p className='border-t border-border px-3 py-2.5 text-xs leading-5 text-muted-foreground'>{t('transcriptEmpty')}</p>

    const text = transcript.map((part) => part.text).join('\n')

    const insertText = () => {
        const blocks = transcript.map((part) => ({ type: 'paragraph', content: [{ type: 'text', text: part.text }] }))
        insertBelowSound(editor, fileId, blocks)
    }

    return (
        <div data-slot='transcript' className='flex min-w-0 flex-col border-t border-border'>
            <ScrollFrame className='max-h-64' viewportClassName='overscroll-contain' contentClassName='py-1'>
                {transcript.map(({ startMs, endMs, text: said }) => (
                    <button
                        key={`${startMs}-${endMs}`}
                        type='button'
                        aria-label={t('transcriptPlay', { time: formatSoundTime(startMs), text: said })}
                        onClick={() => onSeek(startMs)}
                        className='flex w-full items-baseline gap-3 px-3 py-1 text-start text-xs leading-5 hover:bg-muted/60 focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-ring'>
                        <span className='w-10 shrink-0 font-mono text-2xs text-muted-foreground tabular-nums'>{formatSoundTime(startMs)}</span>
                        <span className='min-w-0 wrap-anywhere'>{said}</span>
                    </button>
                ))}
            </ScrollFrame>
            <div className='flex flex-wrap items-center gap-1 border-t border-border p-1 print:hidden'>
                <Button
                    type='button'
                    size='xs'
                    variant='ghost'
                    onClick={() => void copyText(text, { success: t('transcriptCopied'), error: t('askCopyFailed') })}>
                    <Copy aria-hidden='true' />
                    {t('askCopy')}
                </Button>
                {editor.isEditable ? (
                    <>
                        <Button type='button' size='xs' variant='ghost' onClick={insertText}>
                            <TextCursorInput aria-hidden='true' />
                            {t('transcriptInsert')}
                        </Button>
                        <Button type='button' size='xs' variant='ghost' onClick={() => setAsked('summary')}>
                            <Sparkles aria-hidden='true' />
                            {t('soundSummarize')}
                        </Button>
                        <Button type='button' size='xs' variant='ghost' onClick={() => setAsked('minutes')}>
                            <Users aria-hidden='true' />
                            {t('meeting')}
                        </Button>
                    </>
                ) : null}
            </div>
            {asked === null ? null : (
                <AiAnswerDialog
                    title={t(asked === 'minutes' ? 'meeting' : 'soundSummary')}
                    description={t(asked === 'minutes' ? 'minutesDescription' : 'soundSummaryDescription')}
                    messages={
                        asked === 'minutes' ? createMinutesMessages(name, transcript, readWholeMemo(editor)) : createSummaryMessages(name, transcript)
                    }
                    actions={(summary) => [
                        {
                            key: 'insert',
                            label: t('soundSummaryInsert'),
                            onSelect: () => void readMarkdownBlocks(summary).then((blocks) => insertBelowSound(editor, fileId, blocks)),
                        },
                    ]}
                    onOpenChange={() => setAsked(null)}
                />
            )}
        </div>
    )
}
