'use client'

import { Ban, CircleUserRound } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import type { UserSummary } from '@entities/iidx-rank/profile/user-summary.dto'
import { Link } from '@shared/i18n/navigation'
import { getProfilePathname } from '@shared/lib/profile-pathname'
import { ActionMenu } from '@shared/ui/action-menu'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'

type UserNameMenuProps = {
    user: Pick<UserSummary, 'handle' | 'name' | 'isPublic'>
    canBlock: boolean
    isBlocking?: boolean
    onBlock: () => Promise<boolean>
}

export const UserNameMenu: FC<UserNameMenuProps> = ({ user: { handle, name, isPublic }, canBlock, isBlocking = false, onBlock }) => {
    const [isConfirmOpen, setIsConfirmOpen] = useState(false)
    const t = useTranslations()

    const profileItem = { key: 'view-profile', label: t('board.viewProfile'), icon: <CircleUserRound />, href: getProfilePathname(handle) }
    const blockItem = {
        key: 'block-user',
        label: t('board.block'),
        icon: <Ban />,
        isDestructive: true,
        isDisabled: isBlocking,
        onSelect: () => setIsConfirmOpen(true),
    }

    if (!isPublic && !canBlock) return <span>{name}</span>

    return (
        <>
            <ActionMenu
                align='start'
                linkComponent={Link}
                items={[...(isPublic ? [profileItem] : []), ...(canBlock ? [blockItem] : [])]}
                trigger={
                    <Button
                        variant='link'
                        className='h-auto max-w-full shrink justify-start border-0 p-0 text-2xs font-normal text-inherit no-underline hover:text-foreground hover:underline focus-visible:text-foreground focus-visible:underline aria-expanded:text-foreground'>
                        <span className='min-w-0 truncate leading-normal'>{name}</span>
                    </Button>
                }
            />
            <ConfirmDialog
                open={isConfirmOpen}
                onOpenChange={setIsConfirmOpen}
                title={t('board.blockConfirmTitle')}
                description={t('board.blockConfirmDescription', { name })}
                cancelLabel={t('ui.cancel')}
                confirmLabel={t('board.block')}
                onConfirm={onBlock}
            />
        </>
    )
}
