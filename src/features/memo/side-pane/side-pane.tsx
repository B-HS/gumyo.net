'use client'

import { useTranslations } from 'next-intl'
import { type FC, type PropsWithChildren, type ReactNode, useId } from 'react'
import { useIsMobile, useMediaQuery } from '@shared/hooks/use-media-query'
import { BarSheet } from '@shared/ui/bar-sheet'
import { CloseBarButton } from '@shared/ui/close-bar-button'
import { OverlayBar } from '@shared/ui/overlay-bar'

type SidePaneProps = PropsWithChildren<{ title: string; description: string; actions?: ReactNode; onClose: () => void }>

/** From here on there is room for it beside the memo. */
export const SIDE_PANE_MEDIA_QUERY = '(min-width: 64rem)'

/** The column at the end edge, which belongs to the open memo. Below 1024px it lies over the memo, and on a phone it comes from below. */
export const SidePane: FC<SidePaneProps> = ({ title, description, actions, onClose, children }) => {
    const titleId = useId()
    const t = useTranslations('memo')
    const hasRoom = useMediaQuery(SIDE_PANE_MEDIA_QUERY)
    const isMobile = useIsMobile()

    if (hasRoom)
        return (
            <aside
                aria-labelledby={titleId}
                data-slot='side-pane'
                className='flex w-context-panel shrink-0 flex-col border-s border-border bg-background md:min-h-0 print:hidden'>
                <OverlayBar
                    title={
                        <h2 id={titleId} className='truncate'>
                            {title}
                        </h2>
                    }
                    end={
                        <>
                            {actions}
                            <CloseBarButton label={t('close')} onClick={onClose} />
                        </>
                    }
                />
                {children}
            </aside>
        )

    return (
        <BarSheet
            isFilled
            isOpen
            size={isMobile ? 'rise' : 'detail'}
            title={title}
            description={description}
            closeLabel={t('close')}
            headerActions={actions}
            onOpenChange={(isOpen) => {
                if (!isOpen) onClose()
            }}>
            {children}
        </BarSheet>
    )
}
