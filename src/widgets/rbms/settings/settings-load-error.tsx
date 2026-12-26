'use client'

import type { FC } from 'react'
import { RbmsLoadError, type RbmsLoadErrorProps } from '@features/rbms/load-error/rbms-load-error'
import { useFocusHandoff } from '@shared/ui/use-focus-handoff'

const TAB_PANEL_SELECTOR = '[role=tabpanel]'

/** `RbmsLoadError` for a tab of the settings. The keyboard focus moves to the tab panel when the error goes away. */
export const SettingsLoadError: FC<RbmsLoadErrorProps> = (props) => {
    const handoffRef = useFocusHandoff((leaving) => {
        const tabPanel = leaving.closest<HTMLElement>(TAB_PANEL_SELECTOR)

        return () => tabPanel
    })

    return (
        <div ref={handoffRef}>
            <RbmsLoadError {...props} />
        </div>
    )
}
