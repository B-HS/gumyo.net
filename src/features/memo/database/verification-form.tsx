'use client'

import { Check } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { toDay } from '@entities/memo/database/row-period'
import type { MemoValue } from '@entities/memo/database/value.schema'
import { useMe } from '@features/memo/database/use-me'
import { usePersonName } from '@features/memo/people/use-person-name'
import { useToday } from '@shared/hooks/use-today'
import { formatLocalDateTime } from '@shared/lib/date'
import { addDaysToDateOnly } from '@shared/lib/date-only'
import { DateInput } from '@shared/ui/date-input'

type VerificationFormProps = { name: string; value: MemoValue | null; onChange: (value: MemoValue | null) => void; onDone: () => void }

const PERIOD_DAYS = [7, 30, 90] as const

/** Lets the user say that a row is right, and until when. Nobody can say it for somebody else. */
export const VerificationForm: FC<VerificationFormProps> = ({ name, value, onChange, onDone }) => {
    const t = useTranslations('memo.database')
    const me = useMe()
    const today = useToday()
    const namePerson = usePersonName()

    const said = value !== null && 'verification' in value ? value.verification : null
    const until = said === null || said.until === null ? null : toDay(said.until)
    const choices = [
        { until: null, label: t('verifyAlways') },
        ...(today === null ? [] : PERIOD_DAYS.map((count) => ({ until: addDaysToDateOnly(today, count), label: t('verifyDays', { count }) }))),
    ]

    const verify = (day: string | null) => onChange({ verification: { until: day, by: me, at: new Date().toISOString() } })

    return (
        <div className='flex flex-col'>
            {said === null || said.by === null || said.at === null ? null : (
                <p className='border-b border-border px-3 py-2 text-2xs leading-4 text-muted-foreground'>
                    {t('verifiedBy', { name: namePerson(said.by), time: formatLocalDateTime(said.at) })}
                </p>
            )}
            <div role='group' aria-label={name} className='flex flex-col p-1'>
                {choices.map((choice) => {
                    const isChosen = said !== null && until === choice.until
                    return (
                        <Button
                            key={choice.label}
                            type='button'
                            variant='ghost'
                            size='sm'
                            aria-pressed={isChosen}
                            onClick={() => {
                                verify(choice.until)
                                onDone()
                            }}
                            className='justify-start px-2 font-normal'>
                            <span className='flex-1 truncate text-start leading-normal'>{choice.label}</span>
                            {isChosen ? <Check aria-hidden='true' /> : null}
                        </Button>
                    )
                })}
            </div>
            <div className='flex flex-col gap-2 border-t border-border p-3'>
                <DateInput ariaLabel={t('verifyUntil')} value={until} placeholder={t('verifyUntil')} onChange={verify} />
                {said === null ? null : (
                    <Button
                        type='button'
                        variant='outline'
                        size='sm'
                        onClick={() => {
                            onChange(null)
                            onDone()
                        }}>
                        {t('verifyTakeBack')}
                    </Button>
                )}
            </div>
        </div>
    )
}
