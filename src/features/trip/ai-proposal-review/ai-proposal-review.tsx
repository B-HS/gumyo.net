'use client'

import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import type { AiProposal, AiProposalChange, AiProposalDecision } from '@entities/trip/ai/ai.type'
import type { TripScheduleItem, TripScheduleKind } from '@entities/trip/trip/trip.type'
import { BarButton } from '@shared/ui/bar-button'
import { BottomBar } from '@shared/ui/bottom-bar'
import { Section } from '@shared/ui/section'

export type AiProposalReviewProps = {
    proposal: AiProposal
    /** Gives the changed items their current titles. A change of an item that is not in it shows the day and the new values only. */
    trip?: {
        days: readonly { scheduleItems: readonly Pick<TripScheduleItem, 'id' | 'title'>[] }[]
        scheduleKinds: readonly Pick<TripScheduleKind, 'id' | 'label'>[]
    }
    canEdit: boolean
    isPending: boolean
    onDecide: (decision: AiProposalDecision) => void
    onApply: () => void
}

type ProposalAction = AiProposalDecision | 'apply'

const ACTIONS = ['reject', 'approve', 'apply'] as const satisfies readonly ProposalAction[]
const NEXT_ACTION = { pending: 'approve', approved: 'apply', applying: null, rejected: null, applied: null } as const satisfies Record<
    AiProposal['status'],
    ProposalAction | null
>

const joinTexts = (texts: readonly (string | null | undefined)[]) => texts.filter(Boolean).join(' · ')

/**
 * Lists what the AI wants to change. The buttons are left out without `canEdit`, and only an approved proposal can be applied.
 * A button that is off keeps the focus, because pressing it is what turns it off.
 */
export const AiProposalReview: FC<AiProposalReviewProps> = ({ proposal: { status, changes }, trip, canEdit, isPending, onDecide, onApply }) => {
    const t = useTranslations('ai')
    const [pressedAction, setPressedAction] = useState<ProposalAction | null>(null)

    const nextAction = NEXT_ACTION[status]

    const describeChange = ({ operation, dayIndex, itemId, timeLabel, title, note, kindId }: AiProposalChange) => {
        const currentTitle = trip?.days.flatMap(({ scheduleItems }) => scheduleItems).find(({ id }) => id === itemId)?.title
        const name = currentTitle ?? title
        const kindLabel = trip?.scheduleKinds.find(({ id }) => id === kindId)?.label
        return {
            summary: joinTexts([t(`operations.${operation}`), t('day', { day: dayIndex + 1 }), name]),
            details: operation === 'delete' ? '' : joinTexts([timeLabel, title === name ? null : title, kindLabel, note]),
        }
    }

    const handleAction = (action: ProposalAction) => {
        setPressedAction(action)
        if (action === 'apply') onApply()
        else onDecide(action)
    }

    return (
        <Section
            title={t('proposalTitle')}
            headingTag='h3'
            count={changes.length}
            description={t('proposalDescription')}
            foot={
                canEdit ? (
                    <BottomBar
                        placement='section'
                        actions={ACTIONS.map((action) => {
                            const isAvailable = action === nextAction || (action === 'reject' && status === 'pending')
                            const isRunning = isPending && action === pressedAction
                            return (
                                <BarButton
                                    key={action}
                                    label={t(action)}
                                    tone={action === nextAction ? 'primary' : 'default'}
                                    isBusy={isRunning}
                                    isBlocked={!isRunning && (isPending || !isAvailable)}
                                    onClick={() => handleAction(action)}
                                />
                            )
                        })}
                    />
                ) : null
            }>
            <ul className='flex flex-col divide-y divide-border'>
                {changes.map((change, index) => {
                    const { summary, details } = describeChange(change)
                    return (
                        <li key={index} className='flex flex-col gap-1 px-3.5 py-2.5 wrap-anywhere'>
                            <span className='text-xs leading-relaxed'>{summary}</span>
                            {details ? <span className='text-2xs leading-4 text-muted-foreground'>{details}</span> : null}
                        </li>
                    )
                })}
            </ul>
        </Section>
    )
}
