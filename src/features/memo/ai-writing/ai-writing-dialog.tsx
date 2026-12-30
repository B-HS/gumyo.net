'use client'

import type { Editor } from '@tiptap/core'
import {
    AlignLeft,
    ArrowUp,
    Briefcase,
    CornerDownRight,
    Languages,
    ListChecks,
    type LucideIcon,
    PencilLine,
    Rows3,
    Scissors,
    Smile,
    SpellCheck,
    Sparkles,
} from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, type SubmitEvent, useId, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@sharpening/core/components/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@sharpening/core/components/dialog'
import { Textarea } from '@sharpening/core/components/textarea'
import { AiAnswerDialog } from '@features/memo/ai-writing/ai-answer-dialog'
import { AiSuggestDialog } from '@features/memo/ai-writing/ai-suggest-dialog'
import { insertAnswer, readWritingTarget, replaceTarget } from '@features/memo/ai-writing/writing-target'
import { createWritingMessages, TEXT_TASKS, TRANSLATION_TASKS, type WritingTask } from '@features/memo/ai-writing/writing-task'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { EmptyState } from '@shared/ui/empty-state'
import { preventComposingEnter } from '@shared/ui/prevent-composing-enter'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

type AiWritingDialogProps = { editor: Editor; pageId: string; onOpenChange: (isOpen: boolean) => void }

type Stage = WritingTask | 'suggest' | null

const INSTRUCTION_MAX_LENGTH = 2000
const SUBMIT_KEY = 'Enter'
const ICONS: Record<Exclude<WritingTask, 'ask'>, LucideIcon> = {
    improve: Sparkles,
    proofread: SpellCheck,
    shorten: Scissors,
    lengthen: Rows3,
    polite: Briefcase,
    casual: Smile,
    summarize: AlignLeft,
    todos: ListChecks,
    korean: Languages,
    english: Languages,
    japanese: Languages,
    continue: CornerDownRight,
}
/** Their answers stand beside the text and not in its place. */
const ADDED_TASKS: readonly Stage[] = ['summarize', 'todos', 'continue']
const TASK_CLASS =
    'flex h-9 min-w-0 items-center gap-2.5 border-b border-border px-4 text-start text-xs hover:bg-muted/60 focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-ring sm:odd:border-e [&>svg]:size-3.5 [&>svg]:shrink-0 [&>svg]:text-muted-foreground'

/** Has an AI write in a memo: with the chosen text, with the whole memo or from nothing. Nothing changes before the user has seen the answer. */
export const AiWritingDialog: FC<AiWritingDialogProps> = ({ editor, pageId, onOpenChange }) => {
    const id = useId()
    const [target] = useState(() => readWritingTarget(editor))
    const [stage, setStage] = useState<Stage>(null)
    const [instruction, setInstruction] = useState('')

    const t = useTranslations('memo')
    const { pages } = useMemoState()

    const isLocked = (pages.get(pageId)?.encryption ?? null) !== null
    const isEmpty = target.markdown === ''
    const isChosen = target.kind !== 'memo'
    const words = instruction.trim()

    const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault()
        event.stopPropagation()
        if (words !== '') setStage('ask')
    }

    const handleReplace = async (text: string) => {
        if (await replaceTarget(editor, target, text)) return
        await insertAnswer(editor, target, text)
        toast(t('aiWrite.moved'))
    }

    if (stage === 'suggest') return <AiSuggestDialog editor={editor} pageId={pageId} onOpenChange={onOpenChange} />
    if (stage !== null)
        return (
            <AiAnswerDialog
                title={stage === 'ask' ? t('aiWrite.title') : t(`aiWrite.task.${stage}`)}
                description={stage === 'ask' ? words : t(isChosen ? 'aiWrite.chosen' : 'aiWrite.whole')}
                messages={createWritingMessages(stage, target.markdown, words)}
                actions={(text) => {
                    const insert = {
                        key: 'insert',
                        label: t(isChosen ? 'aiWrite.insertBelow' : 'aiWrite.insert'),
                        onSelect: () => void insertAnswer(editor, target, text),
                    }
                    const replace = { key: 'replace', label: t('aiWrite.replace'), onSelect: () => void handleReplace(text) }
                    if (!isChosen) return [insert]
                    return ADDED_TASKS.includes(stage) ? [replace, insert] : [insert, replace]
                }}
                onOpenChange={onOpenChange}
            />
        )

    const renderTask = (task: Exclude<WritingTask, 'ask'>) => {
        const Icon = ICONS[task]
        return (
            <button key={task} type='button' onClick={() => setStage(task)} className={TASK_CLASS}>
                <Icon aria-hidden='true' />
                <span className='min-w-0 truncate'>{t(`aiWrite.task.${task}`)}</span>
            </button>
        )
    }

    return (
        <Dialog open onOpenChange={onOpenChange}>
            <DialogContent data-slot='ai-writing-dialog' className='max-w-xl'>
                <DialogHeader>
                    <DialogTitle>{t('aiWrite.title')}</DialogTitle>
                    <DialogDescription>
                        {t(isEmpty ? 'aiWrite.empty' : isChosen ? 'aiWrite.chosenCount' : 'aiWrite.wholeCount', { count: target.markdown.length })}
                    </DialogDescription>
                </DialogHeader>
                {isLocked ? (
                    <EmptyState size='section' title={t('aiWrite.lockedTitle')} description={t('aiWrite.lockedDescription')} />
                ) : (
                    <>
                        <form onSubmit={handleSubmit} className='relative shrink-0 border-b border-border p-4'>
                            <Textarea
                                id={id}
                                aria-label={t('aiWrite.instruction')}
                                placeholder={t(isEmpty ? 'aiWrite.draftPlaceholder' : 'aiWrite.placeholder')}
                                maxLength={INSTRUCTION_MAX_LENGTH}
                                rows={2}
                                value={instruction}
                                onChange={(event) => setInstruction(event.target.value)}
                                onKeyDown={(event) => {
                                    preventComposingEnter(event)
                                    if (event.key !== SUBMIT_KEY || event.shiftKey || event.defaultPrevented || event.nativeEvent.isComposing) return
                                    event.preventDefault()
                                    if (words !== '') setStage('ask')
                                }}
                                className='pe-11'
                            />
                            <Button
                                type='submit'
                                size='icon-sm'
                                aria-label={t('aiWrite.submit')}
                                disabled={words === ''}
                                className='absolute end-6 bottom-6'>
                                <ArrowUp aria-hidden='true' />
                            </Button>
                        </form>
                        {isEmpty ? null : (
                            <ScrollFrame role='group' aria-label={t('aiWrite.tasks')} className='-mb-px' contentClassName='grid sm:grid-cols-2'>
                                {TEXT_TASKS.map(renderTask)}
                                {TRANSLATION_TASKS.map(renderTask)}
                                {renderTask('continue')}
                                <button type='button' onClick={() => setStage('suggest')} className={TASK_CLASS}>
                                    <PencilLine aria-hidden='true' />
                                    <span className='min-w-0 truncate'>{t('aiWrite.suggest')}</span>
                                </button>
                            </ScrollFrame>
                        )}
                    </>
                )}
            </DialogContent>
        </Dialog>
    )
}
