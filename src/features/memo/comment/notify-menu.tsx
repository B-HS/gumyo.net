'use client'

import { Bell, BellOff } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { DropdownMenu, DropdownMenuContent, DropdownMenuLabel, DropdownMenuTrigger } from '@sharpening/core/components/dropdown-menu'
import { type MemoPage, PAGE_NOTIFIES } from '@entities/memo/page/page.schema'
import { usePageNotify } from '@features/memo/memo-store/use-page-state'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { RadioMenuGroup } from '@shared/ui/radio-menu-group'

const USUAL = 'usual'

/** Which comments on a page the user is told of. It is only for them. */
export const NotifyMenu: FC<{ page: MemoPage }> = ({ page }) => {
    const t = useTranslations('memo')
    const { notify, changeNotify } = usePageNotify(page)
    const Icon = notify === 'none' ? BellOff : Bell

    return (
        <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
                <BarIconButton isWide label={t('comment.notify')}>
                    <Icon aria-hidden='true' />
                </BarIconButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent align='end'>
                <DropdownMenuLabel>{t('comment.notify')}</DropdownMenuLabel>
                <RadioMenuGroup
                    aria-label={t('comment.notify')}
                    value={notify ?? USUAL}
                    options={[
                        { value: USUAL, label: t(page.share === null ? 'comment.notifyUsualOwner' : 'comment.notifyUsual') },
                        ...PAGE_NOTIFIES.map((value) => ({ value, label: t(`comment.notifyOption.${value}`) })),
                    ]}
                    onChange={(value) => void changeNotify(value === USUAL ? null : value)}
                />
            </DropdownMenuContent>
        </DropdownMenu>
    )
}
