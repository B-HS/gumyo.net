'use client'

import { Send } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { cn } from '@sharpening/core/lib/cn'
import type { MemoSource, MemoView } from '@entities/memo/database/database.schema'
import { type AnswerProblem, createOpenForm, type FormAnswers, NO_ANSWERS } from '@entities/memo/form/form'
import { FormBody } from '@features/memo/form/form-body'
import { useFormCommands } from '@features/memo/form/use-form-commands'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import { SegmentedControl } from '@shared/ui/segmented-control'
import { FormEditor } from '@widgets/memo/database-pane/form-editor.client'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'

type FormPaneProps = {
    source: MemoSource
    view: MemoView
    isLocked: boolean
    className?: string
    onDialogOpen: (dialog: MemoDialog) => void
}

type Side = 'edit' | 'preview'

const NO_PROBLEMS: ReadonlyMap<string, AnswerProblem> = new Map()

/** The form as somebody sees it who answers. What is written here goes nowhere. */
const FormPreview: FC<Pick<FormPaneProps, 'source' | 'view'>> = ({ source, view }) => {
    const [answers, setAnswers] = useState<FormAnswers>(NO_ANSWERS)
    const t = useTranslations('memo')
    const form = createOpenForm(view, source)

    return (
        <div className='mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 py-6'>
            <p className='text-2xs leading-4 text-muted-foreground'>{t('form.previewHint')}</p>
            <FormBody
                form={form}
                name={form.title || t('database.viewType.form')}
                headingTag='h2'
                answers={answers}
                problems={NO_PROBLEMS}
                onAnswersChange={setAnswers}
            />
            <Button type='button' disabled className='self-end'>
                <Send aria-hidden='true' />
                {form.submitLabel || t('form.submit')}
            </Button>
        </div>
    )
}

/** What a form asks, beside what those see who answer it. Where there is no room for both, the user goes from one to the other. */
export const FormPane: FC<FormPaneProps> = ({ source, view, isLocked, className, onDialogOpen }) => {
    const [side, setSide] = useState<Side>('edit')

    const t = useTranslations('memo.form')
    const commands = useFormCommands(view, source)
    const { form, isOpen } = commands

    const renderState = () => {
        if (isOpen) return t('stateOpen')
        return t(form.isOpen ? 'stateOver' : 'stateClosed')
    }

    return (
        <ScrollFrame data-slot='form-pane' className={cn('flex-1', className)} contentClassName='@container isolate flex flex-col'>
            <p role='status' className='flex min-h-9 shrink-0 items-center gap-2 border-b border-border px-4 py-2 text-2xs leading-4 md:px-5'>
                <span aria-hidden='true' className={cn('size-2 shrink-0', isOpen ? 'bg-success' : 'bg-muted-foreground/40')} />
                {renderState()}
            </p>
            {isLocked ? (
                <FormPreview source={source} view={view} />
            ) : (
                <>
                    <SegmentedControl
                        aria-label={t('side')}
                        variant='flush'
                        isFullWidth
                        options={[
                            { value: 'edit', label: t('edit') },
                            { value: 'preview', label: t('preview') },
                        ]}
                        value={side}
                        onChange={setSide}
                        className='h-9 shrink-0 border-s-0 border-b border-border @3xl:hidden'
                    />
                    <div className='flex flex-1 items-stretch'>
                        <div
                            className={cn(
                                'min-w-0 flex-1 @3xl:block @3xl:max-w-96 @3xl:border-e @3xl:border-border',
                                side === 'preview' && 'hidden',
                            )}>
                            <FormEditor source={source} commands={commands} onDialogOpen={onDialogOpen} />
                        </div>
                        <div className={cn('min-w-0 flex-1 @3xl:block', side === 'edit' && 'hidden')}>
                            <FormPreview source={source} view={view} />
                        </div>
                    </div>
                </>
            )}
        </ScrollFrame>
    )
}
