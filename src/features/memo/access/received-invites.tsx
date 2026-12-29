'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { receivedInvitesQueryOptions } from '@entities/memo/access/access.query'
import type { ReceivedInvite } from '@entities/memo/access/access.schema'
import { useAccessCommands } from '@features/memo/access/use-access-commands'
import { useAccessText } from '@features/memo/access/use-access-text'
import { BusyButton } from '@shared/ui/busy-button'
import { SectionBar } from '@shared/ui/section-bar'
import { UserRow } from '@shared/ui/user-row'

/** The invites that wait for an answer of the user. */
export const ReceivedInvites: FC<{ onOpen: (invite: ReceivedInvite) => void }> = ({ onOpen }) => {
    const [refusedId, setRefusedId] = useState<string | null>(null)

    const t = useTranslations('memo')
    const { refuseInvite } = useAccessCommands()
    const { getRoleName } = useAccessText()
    const { data: invites = [] } = useQuery({ ...receivedInvitesQueryOptions(), staleTime: 0 })

    const handleRefuse = async (id: string) => {
        setRefusedId(id)
        await refuseInvite(id)
        setRefusedId(null)
    }

    if (invites.length === 0) return null

    return (
        <section aria-label={t('share.received')}>
            <SectionBar title={t('share.received')} headingTag='h3' count={invites.length} />
            <ul className='bg-card'>
                {invites.map((invite) => (
                    <UserRow
                        key={invite.id}
                        name={invite.from.name}
                        avatarUrl={invite.from.image}
                        description={`${invite.title || t('nameless')} · ${getRoleName(invite.role)}`}
                        trailing={
                            <>
                                <BusyButton variant='ghost' isBusy={refusedId === invite.id} onClick={() => void handleRefuse(invite.id)}>
                                    {t('share.refuse')}
                                </BusyButton>
                                <Button type='button' size='sm' onClick={() => onOpen(invite)}>
                                    {t('share.accept')}
                                </Button>
                            </>
                        }
                    />
                ))}
            </ul>
        </section>
    )
}
