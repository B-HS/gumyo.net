'use client'

import type { NodeViewProps } from '@tiptap/react'
import { Copy, Ellipsis, PencilLine, RotateCcw, Sparkles, Square, TextCursorInput, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, type SubmitEvent, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Spinner } from '@sharpening/core/components/spinner'
import { Textarea } from '@sharpening/core/components/textarea'
import { type AiBlockData, createAiBlock } from '@entities/memo/body/ai-block'
import { AiChatMarkdown } from '@features/ai-chat/ai-chat-markdown'
import { stripMarkdownImages } from '@features/ai-chat/strip-markdown-images'
import { AI_MARKDOWN_CLASS } from '@features/memo/ai-writing/ai-markdown-class.constant'
import { useAiAnswer } from '@features/memo/ai-writing/use-ai-answer'
import { readWholeMemo } from '@features/memo/ai-writing/writing-target'
import { createWritingMessages } from '@features/memo/ai-writing/writing-task'
import { useAiChoices } from '@features/memo/ask/use-ai-choices'
import { useAskError } from '@features/memo/ask/use-ask-error'
import { getBodyOwner } from '@features/memo/body-editor/body-owner'
import { readMarkdownBlocks } from '@features/memo/body-editor/read-markdown-blocks'
import { openHref } from '@features/memo/memo-link/open-href'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { copyText } from '@shared/lib/copy-text'
import { ASK_PATH } from '@shared/memo/constants/site'
import { ActionMenu } from '@shared/ui/action-menu'

type AiBlockProps = Pick<NodeViewProps, 'editor' | 'updateAttributes' | 'deleteNode' | 'getPos' | 'node'> & { data: AiBlockData }

const PROMPT_MAX_LENGTH = 2000

/** A request to an AI that stays in the text with its answer. It is asked again only when the user presses for it. */
export const AiBlock: FC<AiBlockProps> = ({ data, editor, node, getPos, updateAttributes, deleteNode }) => {
    const [draft, setDraft] = useState(data.prompt === '' ? '' : null)

    const t = useTranslations('memo')
    const { pages } = useMemoState()
    const { chosen, isLoading } = useAiChoices()
    const { answer, ask, stop } = useAiAnswer()
    const getError = useAskError()

    const isWriting = answer.status === 'writing'
    const isLocked = (pages.get(getBodyOwner(editor))?.encryption ?? null) !== null
    const canAsk = editor.isEditable && !isLocked
    const text = isWriting ? answer.text : data.answer

    const save = (next: AiBlockData) => updateAttributes(createAiBlock(next).attrs)

    const run = (prompt: string) => {
        if (chosen === null) {
            openHref(ASK_PATH)
            return
        }
        const messages = createWritingMessages('ask', readWholeMemo(editor), prompt)
        void ask(chosen.choice, messages, (written) => save({ prompt, answer: written, madeAt: new Date().toISOString() }))
    }

    const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault()
        const prompt = (draft ?? '').trim()
        if (prompt === '') return
        save({ ...data, prompt })
        setDraft(null)
        run(prompt)
    }

    /** The answer becomes a text like any other. */
    const release = async () => {
        const blocks = await readMarkdownBlocks(data.answer)
        const pos = getPos()
        if (pos === undefined || editor.isDestroyed || blocks.length === 0) return
        const { state, view } = editor
        view.dispatch(
            state.tr.replaceWith(
                pos,
                pos + node.nodeSize,
                blocks.map((block) => state.schema.nodeFromJSON(block)),
            ),
        )
    }

    const items = [
        ...(canAsk ? [{ key: 'edit', label: t('aiBlock.edit'), icon: <PencilLine />, onSelect: () => setDraft(data.prompt) }] : []),
        ...(data.answer === ''
            ? []
            : [
                  {
                      key: 'copy',
                      label: t('askCopy'),
                      icon: <Copy />,
                      onSelect: () => void copyText(data.answer, { success: t('askCopied'), error: t('askCopyFailed') }),
                  },
                  ...(editor.isEditable
                      ? [{ key: 'release', label: t('aiBlock.release'), icon: <TextCursorInput />, onSelect: () => void release() }]
                      : []),
              ]),
        ...(editor.isEditable ? [{ key: 'remove', label: t('remove'), icon: <Trash2 />, isDestructive: true, onSelect: deleteNode }] : []),
    ]

    return (
        <section aria-label={t('blockName.aiBlock')} data-slot='ai-block' className='flex w-full min-w-0 flex-col border border-border bg-card'>
            <div className='flex min-h-8 items-center gap-2 ps-3'>
                <Sparkles aria-hidden='true' className='size-3.5 shrink-0 text-muted-foreground' />
                <span className='min-w-0 flex-1 truncate py-1.5 text-xs leading-5 text-muted-foreground'>
                    {data.prompt === '' ? t('blockName.aiBlock') : data.prompt}
                </span>
                {isWriting ? (
                    <Button type='button' size='icon-sm' variant='ghost' aria-label={t('askStop')} onClick={stop}>
                        <Square aria-hidden='true' />
                    </Button>
                ) : null}
                {canAsk && !isWriting && data.prompt !== '' ? (
                    <Button
                        type='button'
                        size='icon-sm'
                        variant='ghost'
                        aria-label={t('aiWriteAgain')}
                        disabled={isLoading}
                        onClick={() => run(data.prompt)}
                        className='print:hidden'>
                        <RotateCcw aria-hidden='true' />
                    </Button>
                ) : null}
                {items.length === 0 ? null : (
                    <ActionMenu
                        trigger={
                            <Button type='button' size='icon-sm' variant='ghost' aria-label={t('aiBlock.menu')} className='print:hidden'>
                                <Ellipsis aria-hidden='true' />
                            </Button>
                        }
                        items={items}
                    />
                )}
            </div>
            {draft === null || !canAsk ? null : (
                <form onSubmit={handleSubmit} className='flex flex-col items-end gap-2 border-t border-border p-3'>
                    <Textarea
                        autoFocus
                        aria-label={t('aiWrite.instruction')}
                        placeholder={t('aiBlock.placeholder')}
                        rows={2}
                        maxLength={PROMPT_MAX_LENGTH}
                        value={draft}
                        onChange={(event) => setDraft(event.target.value)}
                    />
                    <Button type='submit' size='sm' disabled={draft.trim() === ''}>
                        {t('aiWrite.submit')}
                    </Button>
                </form>
            )}
            {isLocked ? (
                <p className='border-t border-border px-3 py-2.5 text-xs leading-5 text-muted-foreground'>{t('aiWrite.lockedDescription')}</p>
            ) : null}
            {answer.status === 'failed' ? (
                <p role='alert' className='border-t border-border px-3 py-2.5 text-xs leading-5 text-destructive'>
                    {getError(answer.error)}
                </p>
            ) : null}
            {isWriting && text === '' ? (
                <div className='flex items-center gap-2 border-t border-border px-3 py-2.5 text-xs text-muted-foreground'>
                    <Spinner aria-hidden='true' />
                    {t('askWriting')}
                </div>
            ) : null}
            {text === '' ? null : (
                <div aria-live='polite' aria-busy={isWriting} className='border-t border-border wrap-anywhere'>
                    <AiChatMarkdown
                        content={stripMarkdownImages(text)}
                        labels={{ checked: t('askChecked'), unchecked: t('askUnchecked') }}
                        className={AI_MARKDOWN_CLASS}
                    />
                </div>
            )}
        </section>
    )
}
