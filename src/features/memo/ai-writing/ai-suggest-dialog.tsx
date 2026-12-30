'use client'

import type { Editor } from '@tiptap/core'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { toast } from 'sonner'
import { Checkbox } from '@sharpening/core/components/checkbox'
import { AiAnswerDialog } from '@features/memo/ai-writing/ai-answer-dialog'
import { createLineMessages, listLines, readLineAnswer, type SuggestedLine } from '@features/memo/ai-writing/line-suggestions'
import { SuggestionView } from '@features/memo/comment/suggestion-view'
import { useCommentCommands } from '@features/memo/comment/use-comment-commands'
import { useMemoStore } from '@features/memo/memo-store/use-memo-store'

type AiSuggestDialogProps = { editor: Editor; pageId: string; onOpenChange: (isOpen: boolean) => void }

/** Has an AI look through the lines of a memo. What it would change is left in the memo as suggestions, to be accepted one by one. */
export const AiSuggestDialog: FC<AiSuggestDialogProps> = ({ editor, pageId, onOpenChange }) => {
    const [lines] = useState(() => listLines(editor))
    const [refusedIds, setRefusedIds] = useState<readonly string[]>([])

    const t = useTranslations('memo')
    const store = useMemoStore()
    const { start } = useCommentCommands(pageId)

    const leave = async (chosen: readonly SuggestedLine[]) => {
        await store.sync()
        const done = { count: 0 }
        for (const { blockId, after } of chosen) {
            const place = { blockId, anchor: null }
            if (!(await start({ id: crypto.randomUUID(), place, text: '', suggestion: { type: 'edit', text: after } }))) break
            done.count += 1
        }
        if (done.count > 0) toast.success(t('aiWrite.suggested', { count: done.count }))
    }

    const renderLines = (text: string) => {
        const found = readLineAnswer(lines, text)
        if (found.length === 0)
            return <p className='px-4 py-6 text-center text-xs leading-normal text-muted-foreground'>{t('aiWrite.nothingToFix')}</p>
        return (
            <ul>
                {found.map((line) => (
                    <li key={line.blockId} className='border-b border-border last:border-b-0'>
                        <label className='flex min-w-0 cursor-pointer items-start gap-3 px-4 py-3'>
                            <Checkbox
                                checked={!refusedIds.includes(line.blockId)}
                                aria-label={line.after}
                                onCheckedChange={(isChosen) =>
                                    setRefusedIds(isChosen === true ? refusedIds.filter((id) => id !== line.blockId) : [...refusedIds, line.blockId])
                                }
                                className='mt-1'
                            />
                            <span className='min-w-0 flex-1'>
                                <SuggestionView suggestion={{ type: 'edit', before: line.before, text: line.after }} />
                            </span>
                        </label>
                    </li>
                ))}
            </ul>
        )
    }

    return (
        <AiAnswerDialog
            title={t('aiWrite.suggest')}
            description={t('aiWrite.suggestDescription')}
            messages={createLineMessages(lines)}
            renderText={renderLines}
            actions={(text) => {
                const chosen = readLineAnswer(lines, text).filter(({ blockId }) => !refusedIds.includes(blockId))
                return [
                    {
                        key: 'leave',
                        label: t('aiWrite.leaveSuggestions', { count: chosen.length }),
                        isDisabled: chosen.length === 0,
                        onSelect: () => void leave(chosen),
                    },
                ]
            }}
            onOpenChange={onOpenChange}
        />
    )
}
