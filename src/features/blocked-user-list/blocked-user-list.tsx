'use client'

import { useId, useRef, type FC, type ReactNode } from 'react'
import { formatLabel } from '@sharpening/core/lib/labels'
import { BusyButton } from '@shared/ui/busy-button'
import { EmptyState } from '@shared/ui/empty-state'
import type { LinkComponentType } from '@shared/ui/link-component.type'
import { listNearControls } from '@shared/ui/list-near-controls'
import { RowList } from '@shared/ui/row-list'
import { SectionBar } from '@shared/ui/section-bar'
import { useFocusHandoff } from '@shared/ui/use-focus-handoff'
import { UserRow } from '@shared/ui/user-row'

export type BlockedUser = { id: string; name: string; handle: string | null; imageUrl: string | null; href?: string | null }
export type BlockedUserListProps = {
    users: readonly BlockedUser[]
    pendingId: string | null
    /** Skeleton or error that takes the place of the list until `users` has arrived. The count is hidden with it. */
    status?: ReactNode
    labels: { title: string; description: string; unblock: string; unblockName: string; empty: string }
    linkComponent?: LinkComponentType
    onUnblock: (id: string) => void
}

/**
 * Section of the users a member has blocked. When the row of a pressed button goes away, the keyboard focus moves to the next button, or to the section.
 */
export const BlockedUserList: FC<BlockedUserListProps> = ({ users, pendingId, status, labels, linkComponent, onUnblock }) => {
    const sectionRef = useRef<HTMLElement>(null)
    const titleId = useId()
    const handoffRef = useFocusHandoff((leaving) => {
        const nearButtons = listNearControls(leaving, 'button')
        return () => nearButtons.find(({ isConnected }) => isConnected) ?? sectionRef.current
    })

    const list =
        users.length === 0 ? (
            <EmptyState size='section' title={labels.empty} className='border-b border-border' />
        ) : (
            <RowList labelledBy={titleId}>
                {users.map(({ id, name, handle, imageUrl, href }) => (
                    <UserRow
                        key={id}
                        name={name}
                        handle={handle}
                        avatarUrl={imageUrl}
                        href={href ?? undefined}
                        linkComponent={linkComponent}
                        trailing={
                            <BusyButton
                                ref={handoffRef}
                                type='button'
                                variant='outline'
                                isBusy={pendingId === id}
                                aria-label={formatLabel(labels.unblockName, { name })}
                                onClick={() => onUnblock(id)}>
                                {labels.unblock}
                            </BusyButton>
                        }
                    />
                ))}
            </RowList>
        )

    return (
        <section
            ref={sectionRef}
            data-slot='blocked-user-list'
            aria-labelledby={titleId}
            tabIndex={-1}
            className='flex min-w-0 flex-col bg-card focus-visible:-outline-offset-1'>
            <SectionBar title={labels.title} titleId={titleId} count={status ? undefined : users.length} />
            <p className='border-b border-border px-3.5 py-2.5 text-2xs leading-4 text-muted-foreground'>{labels.description}</p>
            {status ? <div ref={handoffRef}>{status}</div> : list}
        </section>
    )
}
