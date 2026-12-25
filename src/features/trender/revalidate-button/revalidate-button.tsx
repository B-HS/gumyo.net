'use client'

import { RotateCw } from 'lucide-react'
import type { FC } from 'react'
import { useToastMutation } from '@shared/hooks/use-toast-mutation'
import { BarIconButton } from '@shared/ui/bar-icon-button'

export type RevalidateButtonProps = { onRefresh: () => Promise<void> }

export const RevalidateButton: FC<RevalidateButtonProps> = ({ onRefresh }) => {
    const { isPending, mutate } = useToastMutation({
        mutationFn: onRefresh,
        successMessage: '최신 데이터로 갱신했습니다',
        toErrorMessage: () => '갱신에 실패했습니다',
    })

    return (
        <BarIconButton label='캐시 갱신' isBusy={isPending} onClick={() => mutate()}>
            <RotateCw aria-hidden='true' />
        </BarIconButton>
    )
}
