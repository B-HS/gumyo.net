'use client'

import { useQueryClient } from '@tanstack/react-query'
import { Pause, Play, RefreshCw } from 'lucide-react'
import type { FC } from 'react'
import { useSetMailAccountActivity, useStartMailSync } from '@entities/gumyo/mail-account/mail-account.query'
import type { AdminMailAccount } from '@entities/gumyo/mail-account/mail-account.schema'
import { findRowTable } from '@features/gumyo/resource-table/find-row-table'
import { RowMenuButton } from '@features/gumyo/resource-table/row-menu-button'
import { CONSOLE_QUERY_KEY } from '@shared/gumyo/query/query-key'
import { ActionMenu, type ActionMenuItem } from '@shared/ui/action-menu'
import { useFocusHandoff } from '@shared/ui/use-focus-handoff'

type AdminMailAccountRowMenuProps = { account: AdminMailAccount; onRequestDisable: () => void }

const INACTIVE_NOTE = '사용이 중지된 계정은 동기화할 수 없습니다.'

/** Actions on one account. They send the wanted state, not a flip, and lock only their own row meanwhile. */
export const AdminMailAccountRowMenu: FC<AdminMailAccountRowMenuProps> = ({ account: { id, email, isActive }, onRequestDisable }) => {
    const queryClient = useQueryClient()
    const { mutate: startSync, isPending: isStarting } = useStartMailSync()
    const { mutate: setActivity, isPending: isSwitching } = useSetMailAccountActivity()
    const triggerRef = useFocusHandoff(findRowTable)

    const isBusy = isStarting || isSwitching

    const handleError = () => void queryClient.invalidateQueries({ queryKey: CONSOLE_QUERY_KEY.MAIL_ACCOUNTS.ALL })

    const items: readonly ActionMenuItem[] = [
        {
            key: 'sync',
            label: '지금 동기화',
            icon: <RefreshCw />,
            isDisabled: isBusy || !isActive,
            onSelect: () => startSync(id, { onError: handleError }),
        },
        isActive
            ? { key: 'disable', label: '사용 중지', icon: <Pause />, isDisabled: isBusy, onSelect: onRequestDisable }
            : {
                  key: 'resume',
                  label: '재개',
                  icon: <Play />,
                  isDisabled: isBusy,
                  onSelect: () => setActivity({ id, isActive: true }, { onError: handleError }),
              },
    ]

    return (
        <ActionMenu
            label={isActive ? undefined : INACTIVE_NOTE}
            items={items}
            trigger={<RowMenuButton ref={triggerRef} aria-label={`${email} 메뉴`} aria-busy={isBusy || undefined} rowId={id} />}
        />
    )
}
