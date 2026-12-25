'use client'

import type { FC } from 'react'
import { PageFrame } from '@features/app-shell/page-frame'
import { useConsoleTabs } from '@features/gumyo/console-tabs/console-viewer-context'
import { LOAD_ERROR_LABELS } from '@shared/gumyo/constants/label'
import { LoadError } from '@shared/ui/load-error'

type ConsoleErrorProps = { retry: () => void }

/** Failed console screen. The sidebar and the title bar stay, because the menu button of a phone is in that bar. */
export const ConsoleError: FC<ConsoleErrorProps> = ({ retry }) => {
    const location = useConsoleTabs()

    return (
        <PageFrame title={location?.tab.label}>
            <LoadError {...LOAD_ERROR_LABELS} variant='page' onRetry={retry} />
        </PageFrame>
    )
}
