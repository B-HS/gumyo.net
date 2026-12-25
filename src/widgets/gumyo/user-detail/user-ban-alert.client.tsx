'use client'

import { Ban } from 'lucide-react'
import type { FC } from 'react'
import { useUnbanUser } from '@entities/gumyo/user/user.query'
import { getBanReasonText, type User } from '@entities/gumyo/user/user.schema'
import { ActionAlert } from '@shared/ui/action-alert'
import { BusyButton } from '@shared/ui/busy-button'
import { Timestamp } from '@shared/ui/timestamp'

type UserBanAlertProps = { user: Pick<User, 'id' | 'banReason' | 'banExpires'>; canBan: boolean }

export const UserBanAlert: FC<UserBanAlertProps> = ({ user, canBan }) => {
    const { mutate: unbanUser, isPending } = useUnbanUser()

    return (
        <div className='shrink-0 border-b border-border p-3.5'>
            <ActionAlert
                variant='destructive'
                icon={<Ban />}
                title='차단된 사용자입니다'
                description={
                    <>
                        사유: {getBanReasonText(user.banReason)} · 만료: {user.banExpires ? <Timestamp value={user.banExpires} /> : '무기한'}
                    </>
                }
                actions={
                    canBan ? (
                        <BusyButton type='button' variant='outline' size='sm' isBusy={isPending} onClick={() => unbanUser(user.id)}>
                            차단 해제
                        </BusyButton>
                    ) : undefined
                }
            />
        </div>
    )
}
