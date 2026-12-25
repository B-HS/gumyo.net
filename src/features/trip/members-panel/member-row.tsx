'use client'

import { Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import { Button } from '@sharpening/core/components/button'
import { useUpdateMemberRole } from '@entities/trip/trip/trip.query'
import type { TripMemberView } from '@entities/trip/trip/trip.type'
import { ASSIGNABLE_ROLES } from '@features/trip/members-panel/member-role.constant'
import { OptionSelect } from '@shared/ui/option-select'
import { UserRow } from '@shared/ui/user-row'

export type MemberRowProps = {
    tripId: string
    member: TripMemberView
    onRemove: (trigger: HTMLElement) => void
}

/**
 * Each row has its own request, so changing a role locks only that row. The role of the owner cannot be changed.
 */
export const MemberRow: FC<MemberRowProps> = ({ tripId, member, onRemove }) => {
    const t = useTranslations('tripEditor.members')
    const { mutate, isPending, variables } = useUpdateMemberRole(tripId)

    const { userId, name, email, image, role } = member

    return (
        <UserRow
            name={name}
            avatarUrl={image}
            description={email}
            trailing={
                role === 'owner' ? (
                    <Badge variant='outline'>{t('roles.owner')}</Badge>
                ) : (
                    <>
                        <OptionSelect
                            className='w-28'
                            aria-label={t('roleAria', { name })}
                            options={ASSIGNABLE_ROLES.map((value) => ({ value, label: t(`roles.${value}`) }))}
                            value={isPending ? variables.role : role}
                            disabled={isPending}
                            onValueChange={(nextRole) => mutate({ userId, role: nextRole })}
                        />
                        <Button
                            type='button'
                            variant='ghost'
                            size='icon'
                            aria-label={t('removeAria', { name })}
                            disabled={isPending}
                            onClick={(event) => onRemove(event.currentTarget)}>
                            <Trash2 />
                        </Button>
                    </>
                )
            }
        />
    )
}
