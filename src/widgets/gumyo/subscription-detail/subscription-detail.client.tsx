'use client'

import { CalendarSync } from 'lucide-react'
import { type FC, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { useCalendarSubscription, useCreateSubscription } from '@entities/hub-calendar/hub-calendar.query'
import { LOAD_ERROR_LABELS } from '@shared/gumyo/constants/label'
import { EmptyState } from '@shared/ui/empty-state'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { LoadError } from '@shared/ui/load-error'
import { ConsolePage } from '@widgets/gumyo/console-page/console-page'
import { SubscriptionNameDialog } from '@widgets/gumyo/subscription-detail/subscription-name-dialog.client'
import { SubscriptionRecord } from '@widgets/gumyo/subscription-detail/subscription-record.client'

const CREATE_LABEL = '구독 주소 만들기'

/** Addresses that other calendar apps connect to. Opening the screen never makes them. */
export const SubscriptionDetail: FC = () => {
    const [isCreateOpen, setIsCreateOpen] = useState(false)

    const { data: subscription, isError, isFetching, refetch } = useCalendarSubscription()
    const { mutateAsync: createSubscription } = useCreateSubscription()

    const renderContent = () => {
        if (subscription) return <SubscriptionRecord subscription={subscription} />
        if (subscription === null)
            return (
                <EmptyState
                    title='구독 주소가 없습니다'
                    description='주소를 만들면 휴대폰이나 다른 달력 앱에서 내 일정을 볼 수 있습니다.'
                    icon={<CalendarSync />}
                    action={
                        <Button type='button' variant='outline' size='sm' onClick={() => setIsCreateOpen(true)}>
                            {CREATE_LABEL}
                        </Button>
                    }
                />
            )
        if (isError) return <LoadError {...LOAD_ERROR_LABELS} variant='page' headingTag='h2' isRetrying={isFetching} onRetry={() => void refetch()} />
        return <ListSkeleton label='불러오는 중' count={4} />
    }

    return (
        <>
            <ConsolePage title='구독 주소'>{renderContent()}</ConsolePage>
            <SubscriptionNameDialog
                open={isCreateOpen}
                title={CREATE_LABEL}
                description='다른 달력 앱에 보일 이름입니다.'
                submitLabel='만들기'
                onOpenChange={setIsCreateOpen}
                onSave={createSubscription}
            />
        </>
    )
}
