'use client'

import { useTranslations } from 'next-intl'
import { type FC, type RefObject, useId, useRef, useState } from 'react'
import { listRows } from '@entities/memo/database/database-parts'
import type { MemoSource } from '@entities/memo/database/database.schema'
import { findSprintParts, listOpenTasks, listSprintTasks, planSprint, readSprintRun } from '@entities/memo/database/sprints'
import { useSprintCommands } from '@features/memo/database/use-sprint-commands'
import { useMemoState, useMemoStore } from '@features/memo/memo-store/use-memo-store'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { toDateOnly } from '@shared/lib/date-only'
import { DialogForm } from '@shared/ui/dialog-form'
import { FormField } from '@shared/ui/form-field'
import { OptionSelect } from '@shared/ui/option-select'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import { SubmitDialog } from '@shared/ui/submit-dialog'
import { SwitchField } from '@shared/ui/switch-field'

type FinishSprintDialogProps = { source: MemoSource; onOpenChange: (isOpen: boolean) => void }

const DESTINATIONS = ['next', 'backlog', 'stay'] as const
type Destination = (typeof DESTINATIONS)[number]
type SprintChoice = { to: Destination; startsNext: boolean }

type FinishSprintFormProps = {
    openCount: number
    doneCount: number
    /** What the next sprint is called, also when it is not there yet. */
    nextName: string
    hasNext: boolean
    firstRef: RefObject<HTMLSelectElement | null>
    onSubmit: (choice: SprintChoice) => void
}

const FinishSprintForm: FC<FinishSprintFormProps> = ({ openCount, doneCount, nextName, hasNext, firstRef, onSubmit }) => {
    const id = useId()
    const [to, setTo] = useState<Destination>('next')
    const [startsNext, setStartsNext] = useState(true)

    const t = useTranslations('memo')
    const labels = {
        next: t(hasNext ? 'database.sprintToNext' : 'database.sprintToNew', { name: nextName }),
        backlog: t('database.sprintToBacklog'),
        stay: t('database.sprintToStay'),
    }

    return (
        <DialogForm
            submitLabel={t('database.sprintFinish')}
            cancelLabel={t('cancel')}
            canSubmit
            isPending={false}
            onSubmit={() => onSubmit({ to, startsNext })}>
            <ScrollFrame contentClassName='flex flex-col gap-5 p-4'>
                <p className='text-xs leading-normal text-muted-foreground'>{t('database.sprintResult', { done: doneCount, open: openCount })}</p>
                <FormField label={t('database.sprintOpenTasks')} htmlFor={`${id}-to`}>
                    <OptionSelect
                        ref={firstRef}
                        id={`${id}-to`}
                        options={DESTINATIONS.map((value) => ({ value, label: labels[value] }))}
                        value={to}
                        onValueChange={setTo}
                    />
                </FormField>
                <SwitchField
                    id={`${id}-start`}
                    label={t('database.sprintStartNext', { name: nextName })}
                    checked={startsNext}
                    onCheckedChange={setStartsNext}
                />
            </ScrollFrame>
        </DialogForm>
    )
}

/** Ends the sprint that goes on, and asks what becomes of the tasks that are not done. */
export const FinishSprintDialog: FC<FinishSprintDialogProps> = ({ source, onOpenChange }) => {
    const firstRef = useRef<HTMLSelectElement>(null)
    const t = useTranslations('memo')
    const store = useMemoStore()
    const { pages, sources } = useMemoState()
    const { addSprint, finishSprint } = useSprintCommands()
    const getName = usePageName()

    const parts = findSprintParts(source, sources)
    const run = parts === null ? null : readSprintRun(pages, parts)
    if (parts === null || run === null || run.current === null) return null

    const { current, next } = run
    const tasks = listSprintTasks(listRows(pages, source.id), parts.relation, current.page.id)
    const openCount = listOpenTasks(tasks, source).length
    const plan = planSprint(run, toDateOnly(new Date()), t('database.sprints'))

    /** A sprint that is not there yet is only made when something needs it. */
    const finish = async ({ to, startsNext }: SprintChoice) => {
        const isNextNeeded = startsNext || (to === 'next' && openCount > 0)
        const nextId = next?.page.id ?? (isNextNeeded ? addSprint(parts, { ...plan, isStarted: startsNext }) : null)
        const destinations = { next: nextId, backlog: null, stay: undefined }
        finishSprint(parts, source, {
            sprint: current,
            tasks,
            nextId: destinations[to],
            started: startsNext && nextId !== null ? (store.getState().pages.get(nextId) ?? null) : null,
        })
        return true
    }

    return (
        <SubmitDialog
            slot='finish-sprint-dialog'
            open
            title={t('database.sprintFinishTitle', { name: getName(current.page) })}
            initialFocusRef={firstRef}
            onOpenChange={onOpenChange}>
            {({ submit }) => (
                <FinishSprintForm
                    openCount={openCount}
                    doneCount={tasks.length - openCount}
                    nextName={next === null ? plan.title : getName(next.page)}
                    hasNext={next !== null}
                    firstRef={firstRef}
                    onSubmit={(choice) => submit(finish(choice))}
                />
            )}
        </SubmitDialog>
    )
}
