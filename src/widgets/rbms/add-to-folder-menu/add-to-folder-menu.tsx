'use client'

import { FolderPlus, Link2, LogIn } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import type { FC } from 'react'
import { useSessionUser } from '@entities/rbms/auth/auth.query'
import { isFolderMd5, toNewFolderItem } from '@entities/rbms/folder/folder.schema'
import { getPathname, usePathname } from '@shared/i18n/navigation'
import { createLoginHref } from '@shared/lib/login-path'
import { CONNECT_PATH } from '@shared/rbms/constants/route'
import { FolderChoiceMenu } from '@widgets/rbms/add-to-folder-menu/folder-choice-menu'
import { FolderMenuButton } from '@widgets/rbms/add-to-folder-menu/folder-menu-button'

export type AddToFolderMenuProps = {
    md5: string
    sha256?: string
    title?: string
    artist?: string
    /** Level with the symbol of its table, such as `sl3`. It is only shown in the menu. */
    level?: string
    /** `bar` fills the `end` of `PageFrame`, `button` stands in the text of a dialog. */
    placement?: 'bar' | 'button'
}

/**
 * Menu that puts a chart into folders of the signed-in player. Nothing is drawn for an `md5` that is no hash.
 * Visitors get a link to the sign-in page, and users without a game account one to the page that connects it.
 */
export const AddToFolderMenu: FC<AddToFolderMenuProps> = ({ md5, sha256, title, artist, level, placement = 'button' }) => {
    const t = useTranslations('browse.folder.addMenu')
    const locale = useLocale()
    const pathname = usePathname()
    const { user, isPending } = useSessionUser()

    const chartMd5 = md5.trim().toLowerCase()
    if (!isFolderMd5(chartMd5)) return null

    if (isPending) return <FolderMenuButton placement={placement} icon={<FolderPlus />} label={t('trigger')} disabled />

    const returnPath = getPathname({ href: pathname, locale })
    if (user === null) return <FolderMenuButton placement={placement} icon={<LogIn />} label={t('signIn')} href={createLoginHref(returnPath)} />
    if (user.loginId === null)
        return (
            <FolderMenuButton
                placement={placement}
                icon={<Link2 />}
                label={t('connect')}
                href={createLoginHref(returnPath, { loginPath: CONNECT_PATH })}
            />
        )

    return (
        <FolderChoiceMenu
            key={`${user.id}:${chartMd5}`}
            placement={placement}
            chart={toNewFolderItem({ md5: chartMd5, sha256: sha256?.trim().toLowerCase(), title, artist })}
            chartLabel={title?.trim() || chartMd5}
            level={level}
        />
    )
}
