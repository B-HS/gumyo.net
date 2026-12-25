'use client'

import { useContext, type FC } from 'react'
import { AppSidebarContext } from '@features/app-shell/use-app-sidebar'
import { PageBar, type PageBarProps } from '@shared/ui/page-bar'

export type PageFrameBarProps = Omit<PageBarProps, 'isSticky'>

/**
 * Title bar of `PageFrame`. On mobile it sticks only inside `AppShell`, because a public frame already has a sticky site header there.
 */
export const PageFrameBar: FC<PageFrameBarProps> = (props) => {
    const sidebar = useContext(AppSidebarContext)

    return <PageBar {...props} isSticky={sidebar !== null} />
}
