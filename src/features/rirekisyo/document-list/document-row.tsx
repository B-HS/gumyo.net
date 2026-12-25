'use client'

import { Ellipsis, Eye, FileText, Pencil, Trash2 } from 'lucide-react'
import Link from 'next/link'
import type { FC } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import { Button } from '@sharpening/core/components/button'
import { SidebarNavItem } from '@sharpening/core/components/sidebar'
import type { JapaneseResumeSummary } from '@entities/japanese-resume/japanese-resume.schema'
import { SidebarNavLink } from '@features/app-shell/sidebar-nav-link'
import { useAppSidebar } from '@features/app-shell/use-app-sidebar'
import { useIsMobile } from '@shared/hooks/use-media-query'
import { RIREKISYO_MESSAGES } from '@shared/rirekisyo/messages/ja'
import { ActionMenu } from '@shared/ui/action-menu'

type DocumentRowProps = { document: JapaneseResumeSummary; isActive: boolean; onDelete: () => void }

const { types, menu, view, edit, remove } = RIREKISYO_MESSAGES.shell

/** One document of the sidebar. A collapsed sidebar shows only its icon. */
export const DocumentRow: FC<DocumentRowProps> = ({ document: { id, type, title }, isActive, onDelete }) => {
    const { isCollapsed } = useAppSidebar()
    const isMobile = useIsMobile()
    const href = `/resume/${id}`

    if (isCollapsed)
        return (
            <li>
                <SidebarNavLink href={href} label={title} icon={<FileText />} isActive={isActive} />
            </li>
        )

    return (
        <li className='relative'>
            <SidebarNavItem
                asChild
                icon={<FileText aria-hidden='true' />}
                trailing={<Badge variant='outline'>{types[type]}</Badge>}
                isActive={isActive}
                className='pe-10 outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset'>
                <Link href={href}>{title}</Link>
            </SidebarNavItem>
            <ActionMenu
                trigger={
                    <Button
                        type='button'
                        variant='ghost'
                        size='icon-xs'
                        aria-label={menu(title)}
                        className='absolute end-2 top-1.5 text-muted-foreground hover:text-foreground'>
                        <Ellipsis aria-hidden='true' className='size-4' />
                    </Button>
                }
                side={isMobile ? 'bottom' : 'right'}
                align={isMobile ? 'end' : 'start'}
                items={[
                    { key: 'view', label: view, icon: <Eye />, href },
                    { key: 'edit', label: edit, icon: <Pencil />, href: `${href}/edit` },
                    { key: 'delete', label: remove, icon: <Trash2 />, isDestructive: true, onSelect: onDelete },
                ]}
            />
        </li>
    )
}
