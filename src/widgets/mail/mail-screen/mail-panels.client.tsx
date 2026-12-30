'use client'

import { type FC, type ReactNode, useEffect, useEffectEvent, useRef } from 'react'
import { type PanelProps, useDefaultLayout, useGroupRef, usePanelRef } from 'react-resizable-panels'
import { useMediaQuery } from '@shared/hooks/use-media-query'
import { readStoredValue, writeStoredValue } from '@shared/hooks/use-stored-value'
import { ResizablePanel, ResizablePanelGroup } from '@shared/mail/ui/resizable'
import { ResizableHandle } from '@shared/ui/resizable-handle'

const NARROW_MEDIA_QUERY = '(max-width: 1279px)'
const SHELL_GROUP_ID = 'mail-shell-panels'
const MAIL_GROUP_ID = 'mail-panels'
const BOTTOM_MAIL_LAYOUT_ID = 'mail-panels-bottom'
const CONTENT_PANEL_ID = 'mail-content-panel'
const AI_PANEL_ID = 'ai-chat-panel'
const LIST_PANEL_ID = 'mail-list-panel'
const DETAIL_PANEL_ID = 'mail-detail-panel'
const SHELL_PANEL_IDS = [CONTENT_PANEL_ID, AI_PANEL_ID]
const MAIL_PANEL_IDS = [LIST_PANEL_ID, DETAIL_PANEL_ID]
const AI_PANEL_SIZE_STORAGE_KEY = 'mail-ai-panel-size'
const AI_PANEL_DEFAULT_PERCENT = 30
const AI_PANEL_MIN_SIZE = '22%'
const AI_PANEL_NARROW_MIN_SIZE = '14rem'
const BOTTOM_LIST_SIZES = { defaultSize: '45%', minSize: '25%', maxSize: '70%' }
const SIDE_LIST_SIZES = { defaultSize: '35%', minSize: '35%', maxSize: '50%' }
const NARROW_SIDE_LIST_SIZES = { ...SIDE_LIST_SIZES, minSize: '45%' }

const BOTTOM_DEFAULT_LAYOUT = { [LIST_PANEL_ID]: 45, [DETAIL_PANEL_ID]: 55 }
const SIDE_DEFAULT_LAYOUT = { [LIST_PANEL_ID]: 35, [DETAIL_PANEL_ID]: 65 }

const layoutStorage = { getItem: readStoredValue, setItem: writeStoredValue }

const readAiPanelPercent = () => {
    const percent = Number(readStoredValue(AI_PANEL_SIZE_STORAGE_KEY))
    return percent > 0 ? percent : AI_PANEL_DEFAULT_PERCENT
}

export type MailPanelsProps = {
    list: ReactNode
    detail: ReactNode
    aiPanel: ReactNode
    isAiOpen: boolean
    /** Called when the assistant is folded by dragging its edge. */
    onAiClose: () => void
    isDetailBelow: boolean
}

/** Resizable columns of the wide mail screen: the list with the message beside or below it, and the assistant. Their sizes are kept in this browser. */
export const MailPanels: FC<MailPanelsProps> = ({ list, detail, aiPanel, isAiOpen, onAiClose, isDetailBelow }) => {
    const aiPanelRef = usePanelRef()
    const mailGroupRef = useGroupRef()
    const appliedIsDetailBelowRef = useRef(isDetailBelow)

    const isNarrow = useMediaQuery(NARROW_MEDIA_QUERY)
    const shellLayout = useDefaultLayout({
        id: SHELL_GROUP_ID,
        storage: layoutStorage,
        panelIds: SHELL_PANEL_IDS,
        onlySaveAfterUserInteractions: true,
    })
    const mailLayout = useDefaultLayout({
        id: isDetailBelow ? BOTTOM_MAIL_LAYOUT_ID : MAIL_GROUP_ID,
        storage: layoutStorage,
        panelIds: MAIL_PANEL_IDS,
        onlySaveAfterUserInteractions: true,
    })
    const sideListSizes = isNarrow ? NARROW_SIDE_LIST_SIZES : SIDE_LIST_SIZES
    const listSizes = isDetailBelow ? BOTTOM_LIST_SIZES : sideListSizes

    const handleAiPanelResize: PanelProps['onResize'] = ({ asPercentage }, _id, previousSize) => {
        if (!isAiOpen) return
        if (asPercentage > 0) writeStoredValue(AI_PANEL_SIZE_STORAGE_KEY, String(asPercentage))
        else if (previousSize && previousSize.asPercentage > 0) onAiClose()
    }

    const applyMailLayout = useEffectEvent(() => {
        mailGroupRef.current?.setLayout(mailLayout.defaultLayout ?? (isDetailBelow ? BOTTOM_DEFAULT_LAYOUT : SIDE_DEFAULT_LAYOUT))
    })

    useEffect(() => {
        if (appliedIsDetailBelowRef.current === isDetailBelow) return
        appliedIsDetailBelowRef.current = isDetailBelow
        applyMailLayout()
    }, [isDetailBelow])

    useEffect(() => {
        const panel = aiPanelRef.current
        if (!panel) return
        if (isAiOpen) panel.resize(`${readAiPanelPercent()}%`)
        else panel.collapse()
    }, [isAiOpen, isDetailBelow, aiPanelRef])

    return (
        <ResizablePanelGroup id={SHELL_GROUP_ID} orientation='horizontal' className='min-h-0 flex-1' {...shellLayout}>
            <ResizablePanel id={CONTENT_PANEL_ID} defaultSize='70%' minSize='55%'>
                <ResizablePanelGroup
                    id={MAIL_GROUP_ID}
                    groupRef={mailGroupRef}
                    orientation={isDetailBelow ? 'vertical' : 'horizontal'}
                    className='h-full'
                    {...mailLayout}>
                    <ResizablePanel id={LIST_PANEL_ID} {...listSizes}>
                        {list}
                    </ResizablePanel>
                    <ResizableHandle id='mail-handle' />
                    <ResizablePanel id={DETAIL_PANEL_ID}>{detail}</ResizablePanel>
                </ResizablePanelGroup>
            </ResizablePanel>
            <ResizableHandle id='ai-handle' className={isAiOpen ? undefined : 'hidden'} />
            <ResizablePanel
                id={AI_PANEL_ID}
                panelRef={aiPanelRef}
                collapsible
                collapsedSize='0%'
                defaultSize={`${AI_PANEL_DEFAULT_PERCENT}%`}
                minSize={isNarrow ? AI_PANEL_NARROW_MIN_SIZE : AI_PANEL_MIN_SIZE}
                maxSize='45%'
                onResize={handleAiPanelResize}>
                {aiPanel}
            </ResizablePanel>
        </ResizablePanelGroup>
    )
}
