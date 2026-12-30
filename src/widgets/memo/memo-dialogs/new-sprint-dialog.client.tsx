'use client'

import { useTranslations } from 'next-intl'
import { type FC, type RefObject, useId, useRef, useState } from 'react'
import { Input } from '@sharpening/core/components/input'
import type { MemoSource } from '@entities/memo/database/database.schema'
import { createSprintPeriod, findSprintParts, planSprint, readSprintRun, SPRINT_WEEKS } from '@entities/memo/database/sprints'
import { type NewSprint, useSprintCommands } from '@features/memo/database/use-sprint-commands'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { TITLE_MAX_LENGTH } from '@shared/memo/constants/site'
import { formatDateOnly, toDateOnly } from '@shared/lib/date-only'
import { DateInput } from '@shared/ui/date-input'
import { DialogForm } from '@shared/ui/dialog-form'
import { FormField } from '@shared/ui/form-field'
import { OptionSelect } from '@shared/ui/option-select'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import { SubmitDialog } from '@shared/ui/submit-dialog'
import { SwitchField } from '@shared/ui/switch-field'

type NewSprintDialogProps = { source: MemoSource; onOpenChange: (isOpen: boolean) => void }

type NewSprintFormProps = {
    plan: Omit<NewSprint, 'isStarted'>
    /** Only one sprint goes on at a time. */
    canStart: boolean
    firstRef: RefObject<HTMLInputElement | null>
    onSubmit: (sprint: NewSprint) => void
}

const NewSprintForm: FC<NewSprintFormProps> = ({ plan, canStart, firstRef, onSubmit }) => {
    const id = useId()
    const [title, setTitle] = useState(plan.title)
    const [from, setFrom] = useState(plan.from)
    const [weeks, setWeeks] = useState(plan.weeks)
    const [isStarted, setIsStarted] = useState(canStart)

    const t = useTranslations('memo')
    const { to } = createSprintPeriod(from, weeks)

    return (
        <DialogForm
            submitLabel={t('database.sprintMake')}
            cancelLabel={t('cancel')}
            canSubmit={title.trim() !== ''}
            isPending={false}
            onSubmit={() => onSubmit({ title: title.trim(), from, weeks, isStarted })}>
            <ScrollFrame contentClassName='flex flex-col gap-5 p-4'>
                <FormField label={t('database.sprintName')} htmlFor={`${id}-title`}>
                    <Input
                        ref={firstRef}
                        id={`${id}-title`}
                        value={title}
                        maxLength={TITLE_MAX_LENGTH}
                        onChange={(event) => setTitle(event.target.value)}
                    />
                </FormField>
                <FormField label={t('database.sprintFrom')} htmlFor={`${id}-from`}>
                    <DateInput id={`${id}-from`} ariaLabel={t('database.sprintFrom')} value={from} onChange={setFrom} />
                </FormField>
                <FormField
                    label={t('database.sprintLength')}
                    htmlFor={`${id}-weeks`}
                    hint={t('database.sprintLengthHint', { day: formatDateOnly(to) })}>
                    <OptionSelect
                        id={`${id}-weeks`}
                        aria-describedby={`${id}-weeks-hint`}
                        options={SPRINT_WEEKS.map((count) => ({ value: `${count}`, label: t('database.sprintWeeks', { count }) }))}
                        value={`${weeks}`}
                        onValueChange={(next) => setWeeks(Number(next))}
                    />
                </FormField>
                {canStart ? (
                    <SwitchField id={`${id}-start`} label={t('database.sprintStartNow')} checked={isStarted} onCheckedChange={setIsStarted} />
                ) : null}
            </ScrollFrame>
        </DialogForm>
    )
}

/** Makes a sprint that goes on where the last one ends. */
export const NewSprintDialog: FC<NewSprintDialogProps> = ({ source, onOpenChange }) => {
    const firstRef = useRef<HTMLInputElement>(null)
    const t = useTranslations('memo')
    const { pages, sources } = useMemoState()
    const { addSprint } = useSprintCommands()

    const parts = findSprintParts(source, sources)
    if (parts === null) return null
    const run = readSprintRun(pages, parts)

    const handleSubmit = async (sprint: NewSprint) => {
        addSprint(parts, sprint)
        return true
    }

    return (
        <SubmitDialog slot='new-sprint-dialog' open title={t('database.sprintNew')} initialFocusRef={firstRef} onOpenChange={onOpenChange}>
            {({ submit }) => (
                <NewSprintForm
                    plan={planSprint(run, toDateOnly(new Date()), t('database.sprints'))}
                    canStart={run.current === null}
                    firstRef={firstRef}
                    onSubmit={(sprint) => submit(handleSubmit(sprint))}
                />
            )}
        </SubmitDialog>
    )
}
