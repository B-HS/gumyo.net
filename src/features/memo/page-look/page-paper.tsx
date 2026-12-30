'use client'

import type { FC, PropsWithChildren } from 'react'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { PaperFrame } from '@features/memo/page-look/paper-frame'
import { getTextScale } from '@features/memo/page-look/text-scale'
import { usePageView, useTextSize } from '@features/memo/page-look/use-page-view'

/** The paper of a memo as this device shows it. */
export const PagePaper: FC<PropsWithChildren<{ page: MemoPage }>> = ({ page: { id, style }, children }) => {
    const { view } = usePageView(id)
    const { textSize } = useTextSize()

    return (
        <PaperFrame
            style={style}
            scale={getTextScale({ textSize, zoom: view.zoom, isSmall: style?.isSmall === true })}
            theme={view.theme === 'system' ? undefined : view.theme}>
            {children}
        </PaperFrame>
    )
}
