'use client'

import { useTranslations } from 'next-intl'
import { type FC, type RefObject, useRef, useState } from 'react'
import type { MemoSchedule } from '@entities/memo/notification/notification.schema'
import type { MemoPage } from '@entities/memo/page/page.schema'
import type { MemoRepeat } from '@entities/memo/reminder/reminder.schema'
import { useTemplateName } from '@features/memo/database/use-template-name'
import { useTemplateRules } from '@features/memo/reminder/use-template-rules'
import { RepeatField } from '@features/memo/repeat/repeat-field'
import { StartField } from '@features/memo/repeat/start-field'
import { addDaysToDateOnly, toDateOnly } from '@shared/lib/date-only'
import { getLocalTimeZone } from '@shared/lib/get-local-time-zone'
import { createLocalMoment, FIRST_TIME, readLocalMoment } from '@shared/memo/lib/local-moment'
import { DialogForm } from '@shared/ui/dialog-form'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import { SubmitDialog } from '@shared/ui/submit-dialog'

type TemplateRepeatDialogProps = { template: MemoPage; onOpenChange: (isOpen: boolean) => void }

type TemplateRepeatFormProps = {
    rule: MemoSchedule | null
    firstRef: RefObject<HTMLSelectElement | null>
    isPending: boolean
    onSubmit: (rule: { startsAt: string; timeZone: string; repeat: MemoRepeat } | null) => void
}

const SKELETON_COUNT = 2

const TemplateRepeatForm: FC<TemplateRepeatFormProps> = ({ rule, firstRef, isPending, onSubmit }) => {
    const [repeat, setRepeat] = useState(rule?.repeat ?? null)
    const [start, setStart] = useState(() =>
        rule === null ? { day: addDaysToDateOnly(toDateOnly(new Date()), 1), time: FIRST_TIME } : readLocalMoment(rule.startsAt),
    )

    const t = useTranslations('memo')

    const submit = () =>
        onSubmit(repeat === null ? null : { startsAt: createLocalMoment(start.day, start.time), timeZone: getLocalTimeZone(), repeat })

    return (
        <DialogForm submitLabel={t('templateRepeatSave')} cancelLabel={t('cancel')} canSubmit isPending={isPending} onSubmit={submit}>
            <ScrollFrame contentClassName='flex flex-col gap-5 p-4'>
                <RepeatField ref={firstRef} repeat={repeat} onChange={setRepeat} />
                {repeat === null ? null : <StartField {...start} hint={t('templateRepeatHint')} onChange={(day, time) => setStart({ day, time })} />}
            </ScrollFrame>
        </DialogForm>
    )
}

/** Lets a template make a row by itself from time to time. */
export const TemplateRepeatDialog: FC<TemplateRepeatDialogProps> = ({ template, onOpenChange }) => {
    const firstRef = useRef<HTMLSelectElement>(null)

    const t = useTranslations('memo')
    const getTemplateName = useTemplateName()
    const { isPending: isReading, findRule, saveRule } = useTemplateRules()

    return (
        <SubmitDialog
            slot='template-repeat-dialog'
            open
            title={t('templateRepeatTitle')}
            description={t('templateRepeatDescription', { name: getTemplateName(template) })}
            initialFocusRef={firstRef}
            onOpenChange={onOpenChange}>
            {({ isPending, submit }) =>
                isReading ? (
                    <ListSkeleton label={t('templateRepeatTitle')} count={SKELETON_COUNT} />
                ) : (
                    <TemplateRepeatForm
                        rule={findRule(template.id)}
                        firstRef={firstRef}
                        isPending={isPending}
                        onSubmit={(rule) => submit(saveRule(template.id, rule))}
                    />
                )
            }
        </SubmitDialog>
    )
}
