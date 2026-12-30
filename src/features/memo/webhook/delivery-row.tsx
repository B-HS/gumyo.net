'use client'

import { ChevronRight, RotateCw } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useId, useState } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import { cn } from '@sharpening/core/lib/cn'
import type { DeliveryStatus, WebhookDelivery } from '@entities/memo/webhook/webhook.schema'
import { useEventName } from '@features/memo/webhook/use-event-name'
import { formatLocalDateTime } from '@shared/lib/date'
import { BusyButton } from '@shared/ui/busy-button'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

type DeliveryRowProps = { delivery: WebhookDelivery; onSendAgain: () => Promise<unknown> }

const STATUS_VARIANT = { waiting: 'outline', sending: 'outline', delivered: 'secondary', failed: 'destructive' } as const satisfies Record<
    DeliveryStatus,
    string
>
const INDENT = 2

/** What was sent to a webhook and what came back. It opens to show all of it. */
export const DeliveryRow: FC<DeliveryRowProps> = ({ delivery, onSendAgain }) => {
    const { event, payload, status, attempts, nextAt, responseStatus, failure, durationMs, createdAt } = delivery
    const id = useId()
    const [isOpen, setIsOpen] = useState(false)
    const [isSending, setIsSending] = useState(false)

    const t = useTranslations('memo')
    const getEventName = useEventName()

    const handleSendAgain = async () => {
        setIsSending(true)
        await onSendAgain()
        setIsSending(false)
    }

    const facts = [
        t('deliveryAttempts', { count: attempts }),
        ...(durationMs === null ? [] : [`${durationMs}ms`]),
        ...(nextAt === null ? [] : [t('deliveryNext', { time: formatLocalDateTime(nextAt) })]),
    ]

    return (
        <li data-slot='delivery-row' className='border-b border-border bg-card'>
            <button
                type='button'
                aria-expanded={isOpen}
                aria-controls={id}
                onClick={() => setIsOpen(!isOpen)}
                className='flex min-h-10 w-full items-center gap-2.5 px-3.5 py-1.5 text-start text-xs leading-5 outline-none hover:bg-muted/60 focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset'>
                <ChevronRight
                    aria-hidden='true'
                    className={cn('size-3.5 shrink-0 text-muted-foreground transition-transform', isOpen && 'rotate-90')}
                />
                <span className='min-w-0 flex-1 truncate font-medium'>{getEventName(event)}</span>
                {responseStatus === null ? null : (
                    <span className='shrink-0 font-mono text-2xs text-muted-foreground tabular-nums'>{responseStatus}</span>
                )}
                <Badge variant={STATUS_VARIANT[status]} className='shrink-0'>
                    {t(`deliveryStatus.${status}`)}
                </Badge>
                <time dateTime={createdAt} className='shrink-0 font-mono text-2xs text-muted-foreground tabular-nums max-sm:hidden'>
                    {formatLocalDateTime(createdAt)}
                </time>
            </button>
            {isOpen ? (
                <div id={id} className='flex flex-col gap-2.5 border-t border-border bg-muted/20 px-3.5 py-3'>
                    <p className='text-2xs leading-4 text-muted-foreground tabular-nums'>{facts.join(' · ')}</p>
                    {failure === null ? null : <p className='font-mono text-2xs leading-4 wrap-anywhere text-destructive'>{failure}</p>}
                    <ScrollFrame orientation='both' className='max-h-72 border border-border bg-card'>
                        <pre aria-label={t('deliveryPayload')} className='w-max min-w-full px-3 py-2 font-mono text-2xs leading-4'>
                            {JSON.stringify(payload, null, INDENT)}
                        </pre>
                    </ScrollFrame>
                    <BusyButton
                        variant='outline'
                        isBusy={isSending}
                        icon={<RotateCw aria-hidden='true' />}
                        onClick={() => void handleSendAgain()}
                        className='self-start'>
                        {t('deliveryAgain')}
                    </BusyButton>
                </div>
            ) : null}
        </li>
    )
}
