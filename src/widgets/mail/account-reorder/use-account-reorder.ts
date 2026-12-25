'use client'

import { arrayMove } from '@dnd-kit/sortable'
import { useTranslations } from 'next-intl'
import { useReorderMailboxAccounts } from '@entities/mailbox/mailbox-account.query'
import type { MailboxAccount } from '@entities/mailbox/mailbox.schema'
import type { SortableListAnnouncements } from '@shared/mail/ui/sortable-list'

const MOVE_UP_STEP = -1
const MOVE_DOWN_STEP = 1

type ReorderableAccount = Pick<MailboxAccount, 'id' | 'displayName' | 'email'>

export const useAccountReorder = (accounts: ReorderableAccount[]) => {
    const t = useTranslations('mail.reorder')
    const reorderAccounts = useReorderMailboxAccounts()

    const accountIds = accounts.map((account) => account.id)

    const readAccountName = (accountId: number) => {
        const account = accounts.find((candidate) => candidate.id === accountId)
        if (!account) return ''
        return account.displayName ?? account.email
    }

    const reorder = (orderedIds: number[]) => reorderAccounts.mutate(orderedIds)

    const canMoveBy = (accountId: number, step: number) => {
        const index = accountIds.indexOf(accountId)
        return index >= 0 && index + step >= 0 && index + step < accountIds.length
    }

    const moveBy = (accountId: number, step: number) => {
        if (!canMoveBy(accountId, step)) return
        const index = accountIds.indexOf(accountId)
        reorder(arrayMove(accountIds, index, index + step))
    }

    const announcements: SortableListAnnouncements = {
        instructions: t('hint'),
        onPickUp: ({ id, position, total }) => t('pickedUp', { name: readAccountName(id), position, total }),
        onMove: ({ id, position, total }) => t('moved', { name: readAccountName(id), position, total }),
        onDrop: ({ id, position, total }) => t('dropped', { name: readAccountName(id), position, total }),
        onCancel: ({ id, position }) => t('cancelled', { name: readAccountName(id), position }),
    }

    return {
        reorder,
        moveUp: (accountId: number) => moveBy(accountId, MOVE_UP_STEP),
        moveDown: (accountId: number) => moveBy(accountId, MOVE_DOWN_STEP),
        canMoveUp: (accountId: number) => canMoveBy(accountId, MOVE_UP_STEP),
        canMoveDown: (accountId: number) => canMoveBy(accountId, MOVE_DOWN_STEP),
        announcements,
        isPending: reorderAccounts.isPending,
    }
}
