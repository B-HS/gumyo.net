'use client'

import { Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useRef, useState } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import { Button } from '@sharpening/core/components/button'
import { useRemoveInvite, useRemoveMember, useTripMembers } from '@entities/trip/trip/trip.query'
import { InviteForm } from '@features/trip/members-panel/invite-form'
import { MemberRow } from '@features/trip/members-panel/member-row'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { EmptyState } from '@shared/ui/empty-state'
import { ListRow } from '@shared/ui/list-row'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { LoadError } from '@shared/ui/load-error'
import { RowList } from '@shared/ui/row-list'
import { Section } from '@shared/ui/section'

export type MembersPanelProps = { tripId: string }

type Removal = { kind: 'member'; userId: string; name: string } | { kind: 'invite'; inviteId: string; email: string }

const SKELETON_COUNT = 3

/**
 * Members and pending invites of a trip. Render it only for the owner, because nobody else may read them.
 * It has a form of its own, so keep it outside of any other form.
 */
export const MembersPanel: FC<MembersPanelProps> = ({ tripId }) => {
    const panelRef = useRef<HTMLDivElement>(null)
    const triggerRef = useRef<HTMLElement>(null)

    const t = useTranslations('tripEditor.members')
    const tCommon = useTranslations('common')
    const tUi = useTranslations('ui')
    const { data, isError, refetch } = useTripMembers(tripId)
    const removeMember = useRemoveMember(tripId)
    const removeInvite = useRemoveInvite(tripId)
    const [removal, setRemoval] = useState<Removal | null>(null)
    const [isConfirmOpen, setIsConfirmOpen] = useState(false)

    const askRemoval = (nextRemoval: Removal, trigger: HTMLElement) => {
        triggerRef.current = trigger
        setRemoval(nextRemoval)
        setIsConfirmOpen(true)
    }

    const handleRemove = async () => {
        if (removal?.kind === 'member') await removeMember.mutateAsync(removal.userId)
        if (removal?.kind === 'invite') await removeInvite.mutateAsync(removal.inviteId)
    }

    const handleCloseAutoFocus = (event: Event) => {
        event.preventDefault()
        const target = triggerRef.current?.isConnected ? triggerRef.current : panelRef.current
        target?.focus({ preventScroll: true })
    }

    const confirmText =
        removal?.kind === 'invite'
            ? {
                  title: t('cancelInviteTitle'),
                  description: t('cancelInviteDescription', { email: removal.email }),
                  confirmLabel: t('cancelInviteTitle'),
              }
            : { title: t('removeTitle'), description: t('removeDescription', { name: removal?.name ?? '' }), confirmLabel: t('remove') }

    return (
        <div
            ref={panelRef}
            role='group'
            aria-label={t('title')}
            tabIndex={-1}
            data-slot='members-panel'
            className='flex min-w-0 flex-col focus-visible:-outline-offset-1'>
            <Section title={t('title')} description={t('description')} count={data?.members.length}>
                {data ? (
                    <RowList label={t('title')} hasClosingLine={false}>
                        {data.members.map((member) => (
                            <MemberRow
                                key={member.userId}
                                tripId={tripId}
                                member={member}
                                onRemove={(trigger) => askRemoval({ kind: 'member', userId: member.userId, name: member.name }, trigger)}
                            />
                        ))}
                    </RowList>
                ) : null}
                {!data && isError ? (
                    <LoadError
                        title={t('loadFailed')}
                        description={tCommon('retryDescription')}
                        retryLabel={tCommon('actions.retry')}
                        nextFocusRef={panelRef}
                        onRetry={() => refetch()}
                    />
                ) : null}
                {!data && !isError ? <ListSkeleton label={t('title')} count={SKELETON_COUNT} variant='user' hasClosingLine={false} /> : null}
            </Section>
            <Section title={t('inviteTitle')} description={t('inviteDescription')} count={data?.invites.length}>
                <InviteForm tripId={tripId} />
                {data?.invites.length === 0 ? <EmptyState size='inline' title={t('noInvites')} /> : null}
                {data && data.invites.length > 0 ? (
                    <RowList label={t('inviteTitle')} hasClosingLine={false}>
                        {data.invites.map(({ id, email, role }) => (
                            <ListRow
                                key={id}
                                title={email}
                                description={t('waiting')}
                                trailing={
                                    <>
                                        <Badge variant='outline'>{t(`roles.${role}`)}</Badge>
                                        <Button
                                            type='button'
                                            variant='ghost'
                                            size='icon-sm'
                                            aria-label={t('cancelInviteAria', { email })}
                                            onClick={(event) => askRemoval({ kind: 'invite', inviteId: id, email }, event.currentTarget)}>
                                            <Trash2 />
                                        </Button>
                                    </>
                                }
                            />
                        ))}
                    </RowList>
                ) : null}
            </Section>
            <ConfirmDialog
                {...confirmText}
                open={isConfirmOpen}
                cancelLabel={tUi('cancel')}
                onOpenChange={setIsConfirmOpen}
                onConfirm={handleRemove}
                onCloseAutoFocus={handleCloseAutoFocus}
            />
        </div>
    )
}
