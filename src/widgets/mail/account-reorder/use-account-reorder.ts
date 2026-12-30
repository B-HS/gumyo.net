'use client'

import { arrayMove } from '@dnd-kit/sortable'
import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { useReorderMailboxAccounts } from '@entities/mailbox/mailbox-account.query'
import type { MailboxAccount } from '@entities/mailbox/mailbox.schema'
import { sortMailboxAccounts } from '@entities/mailbox/sort-mailbox-accounts'
import type { SortableRowsLabels } from '@features/sortable-rows/sortable-rows'

const MOVE_UP_STEP = -1
const MOVE_DOWN_STEP = 1

/** Saves the order of the mail accounts. `orderedAccounts` has the new order at once, so that a dropped row does not jump back for a moment. */
export const useAccountReorder = (accounts: MailboxAccount[]) => {
    const [pendingIds, setPendingIds] = useState<number[] | null>(null)
    const t = useTranslations('mail.reorder')
    const reorderAccounts = useReorderMailboxAccounts()

    const orderedAccounts = pendingIds === null ? accounts : sortMailboxAccounts(accounts, pendingIds)
    const accountIds = orderedAccounts.map(({ id }) => id)

    const getName = (id: string) => {
        const account = accounts.find((candidate) => String(candidate.id) === id)
        return account?.displayName ?? account?.email ?? ''
    }

    const reorder = (from: number, to: number) => {
        const nextIds = arrayMove(accountIds, from, to)
        setPendingIds(nextIds)
        reorderAccounts.mutate(nextIds, { onSettled: () => setPendingIds(null) })
    }

    const canMoveBy = (accountId: number, step: number) => {
        const index = accountIds.indexOf(accountId)
        return index >= 0 && index + step >= 0 && index + step < accountIds.length
    }

    const moveBy = (accountId: number, step: number) => {
        if (!canMoveBy(accountId, step)) return
        const index = accountIds.indexOf(accountId)
        reorder(index, index + step)
    }

    const labels: SortableRowsLabels = {
        instructions: t('hint'),
        pickedUp: ({ id, position, total }) => t('pickedUp', { name: getName(id), position, total }),
        moved: ({ id, position, total }) => t('moved', { name: getName(id), position, total }),
        dropped: ({ id, position, total }) => t('dropped', { name: getName(id), position, total }),
        cancelled: ({ id, position }) => t('cancelled', { name: getName(id), position }),
    }

    return {
        orderedAccounts,
        sortableProps: { ids: accountIds.map(String), labels, onReorder: reorder },
        moveUp: (accountId: number) => moveBy(accountId, MOVE_UP_STEP),
        moveDown: (accountId: number) => moveBy(accountId, MOVE_DOWN_STEP),
        canMoveUp: (accountId: number) => canMoveBy(accountId, MOVE_UP_STEP),
        canMoveDown: (accountId: number) => canMoveBy(accountId, MOVE_DOWN_STEP),
    }
}
