'use client'

import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { useCalendarUse } from '@features/memo/calendar/use-calendar-use'

/** Asks somebody without any event whether the calendar should be here. The answer can be changed in the settings. */
export const CalendarQuestion: FC = () => {
    const [isPending, setIsPending] = useState(false)

    const t = useTranslations('memo')
    const { state, choose } = useCalendarUse()

    if (state !== 'ask') return null

    const answer = async (showsCalendar: boolean) => {
        setIsPending(true)
        await choose(showsCalendar)
        setIsPending(false)
    }

    return (
        <section aria-label={t('event.askTitle')} data-slot='calendar-question' className='flex flex-col gap-3 border-b border-border bg-card p-3.5'>
            <div className='flex flex-col gap-1'>
                <p className='text-xs leading-normal font-semibold'>{t('event.askTitle')}</p>
                <p className='text-xs leading-relaxed text-muted-foreground'>{t('event.askDescription')}</p>
            </div>
            <div className='flex flex-wrap gap-2'>
                <Button type='button' size='sm' disabled={isPending} onClick={() => void answer(true)}>
                    {t('event.askYes')}
                </Button>
                <Button type='button' size='sm' variant='ghost' disabled={isPending} onClick={() => void answer(false)}>
                    {t('event.askNo')}
                </Button>
            </div>
        </section>
    )
}
