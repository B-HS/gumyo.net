'use client'

import { Plus } from 'lucide-react'
import Link from 'next/link'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { SIDEBAR_CELL_CLASS } from '@features/app-shell/sidebar-cell-class.constant'
import { useAppSidebar } from '@features/app-shell/use-app-sidebar'
import { RIREKISYO_MESSAGES } from '@shared/rirekisyo/messages/ja'
import { BarIconButton } from '@shared/ui/bar-icon-button'

const { create } = RIREKISYO_MESSAGES.shell
const CREATE_PATH = '/resume/new'

/** Fills the bar at the bottom of the sidebar. */
export const DocumentCreateLink: FC = () => {
    const { isCollapsed } = useAppSidebar()

    if (isCollapsed)
        return (
            <BarIconButton label={create} href={CREATE_PATH} line='none' tooltipSide='right' className={SIDEBAR_CELL_CLASS.COLLAPSED}>
                <Plus aria-hidden='true' />
            </BarIconButton>
        )

    return (
        <Button asChild size='bar' className='w-full'>
            <Link href={CREATE_PATH}>
                <Plus aria-hidden='true' />
                {create}
            </Link>
        </Button>
    )
}
