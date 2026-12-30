'use client'

import { useTranslations } from 'next-intl'
import { type FC, useId, useState } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@sharpening/core/components/dialog'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { useMe } from '@features/memo/database/use-me'
import { useMemoCommands } from '@features/memo/memo-commands/use-memo-commands'
import { useOwnerName } from '@features/memo/people/use-owner-name'
import { usePagePeople } from '@features/memo/people/use-page-people'
import { useToday } from '@shared/hooks/use-today'
import { addDaysToDateOnly } from '@shared/lib/date-only'
import { DateInput } from '@shared/ui/date-input'
import { DialogForm } from '@shared/ui/dialog-form'
import { FormField } from '@shared/ui/form-field'
import { OptionSelect } from '@shared/ui/option-select'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import { SegmentedControl } from '@shared/ui/segmented-control'

type PageCheckDialogProps = { page: MemoPage; onOpenChange: (isOpen: boolean) => void }

const NOBODY = 'nobody'
const DAY_LENGTH = 10
const PERIODS = { none: null, week: 7, month: 30, quarter: 90 } as const
const PERIOD_LABELS = {
    none: 'check.untilNone',
    week: 'check.untilWeek',
    month: 'check.untilMonth',
    quarter: 'check.untilQuarter',
    day: 'check.untilDay',
} as const

type Period = keyof typeof PERIOD_LABELS

const PERIOD_NAMES = ['none', 'week', 'month', 'quarter', 'day'] as const satisfies readonly Period[]

/** Writes down who takes care of a memo and until when it can be relied on. */
export const PageCheckDialog: FC<PageCheckDialogProps> = ({ page, onOpenChange }) => {
    const id = useId()
    const today = useToday() ?? ''
    const before = page.verification?.until?.slice(0, DAY_LENGTH) ?? null
    const [ownerId, setOwnerId] = useState(page.ownerId ?? NOBODY)
    const [isChecked, setIsChecked] = useState(page.verification !== null)
    const [period, setPeriod] = useState<Period>(before === null ? 'none' : 'day')
    const [day, setDay] = useState(before)

    const t = useTranslations('memo')
    const me = useMe()
    const people = usePagePeople(page)
    const getOwnerName = useOwnerName(page)
    const { changeCheck } = useMemoCommands()

    const ownerIds = [
        ...new Set([...(me === null ? [] : [me]), ...people.map((person) => person.id), ...(page.ownerId === null ? [] : [page.ownerId])]),
    ]

    const choosePeriod = (next: Period) => {
        setPeriod(next)
        if (next === 'day') setDay(day ?? today)
    }

    const getUntil = () => {
        if (period === 'day') return day
        const days = PERIODS[period]
        return days === null ? null : addDaysToDateOnly(today, days)
    }

    const handleSubmit = () => {
        const until = getUntil()
        const isSame = page.verification !== null && isChecked && until === before
        changeCheck(page, {
            ownerId: ownerId === NOBODY ? null : ownerId,
            ...(isSame ? {} : { verification: isChecked ? { until } : null }),
        })
        onOpenChange(false)
    }

    return (
        <Dialog open onOpenChange={onOpenChange}>
            <DialogContent data-slot='page-check-dialog'>
                <DialogHeader>
                    <DialogTitle>{t('check.title')}</DialogTitle>
                    <DialogDescription>{t('check.description')}</DialogDescription>
                </DialogHeader>
                <DialogForm submitLabel={t('check.submit')} cancelLabel={t('cancel')} canSubmit={today !== ''} onSubmit={handleSubmit}>
                    <ScrollFrame contentClassName='flex flex-col gap-4 p-4'>
                        <FormField label={t('check.owner')} htmlFor={`${id}-owner`}>
                            <OptionSelect
                                id={`${id}-owner`}
                                options={[
                                    { value: NOBODY, label: t('check.ownerNone') },
                                    ...ownerIds.map((value) => ({ value, label: getOwnerName(value) })),
                                ]}
                                value={ownerId}
                                onValueChange={setOwnerId}
                            />
                        </FormField>
                        <FormField label={t('check.state')} htmlFor={`${id}-state`}>
                            <SegmentedControl
                                aria-label={t('check.state')}
                                options={[
                                    { value: 'no', label: t('check.notChecked') },
                                    { value: 'yes', label: t('check.checked') },
                                ]}
                                value={isChecked ? 'yes' : 'no'}
                                onChange={(next) => setIsChecked(next === 'yes')}
                                isFullWidth
                            />
                        </FormField>
                        {isChecked ? (
                            <FormField label={t('check.until')} htmlFor={`${id}-until`}>
                                <div className='flex flex-col gap-2'>
                                    <SegmentedControl
                                        aria-label={t('check.until')}
                                        options={PERIOD_NAMES.map((name) => ({ value: name, label: t(PERIOD_LABELS[name]) }))}
                                        value={period}
                                        onChange={choosePeriod}
                                        isFullWidth
                                    />
                                    {period === 'day' ? <DateInput ariaLabel={t('check.untilDate')} value={day} onChange={setDay} /> : null}
                                </div>
                            </FormField>
                        ) : null}
                    </ScrollFrame>
                </DialogForm>
            </DialogContent>
        </Dialog>
    )
}
