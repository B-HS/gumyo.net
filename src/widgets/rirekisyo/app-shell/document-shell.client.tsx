'use client'

import { type FC, type PropsWithChildren, useState } from 'react'
import { VirtualScroll } from '@sharpening/core/components/virtual-scroll'
import { AppShell } from '@features/app-shell/app-shell'
import { AppSidebarTrigger } from '@features/app-shell/app-sidebar-trigger'
import { PageFrameBar } from '@features/app-shell/page-frame-bar'
import { DocumentCreateLink } from '@features/rirekisyo/document-list/document-create-link'
import type { DocumentFilter } from '@features/rirekisyo/document-list/document-filter'
import { SITES } from '@shared/constants/site'
import { SIDEBAR_COOKIE_NAME } from '@shared/rirekisyo/constants/sidebar'
import { RIREKISYO_MESSAGES } from '@shared/rirekisyo/messages/ja'
import { BrandLink } from '@shared/ui/brand-link'
import { AiAssistant } from '@widgets/rirekisyo/ai-assistant/ai-assistant.client'
import { DocumentNav } from '@widgets/rirekisyo/app-shell/document-nav.client'

type DocumentShellProps = PropsWithChildren<{ defaultCollapsed: boolean }>

const { name } = SITES.rirekisyo

/** Frame of every signed-in screen. In print only the content is left, in the normal flow so that it breaks across pages. */
export const DocumentShell: FC<DocumentShellProps> = ({ defaultCollapsed, children }) => {
    const [filter, setFilter] = useState<DocumentFilter>('all')

    return (
        <AppShell
            brand={<BrandLink variant='sidebar' name={name} className='font-sans normal-case' />}
            nav={<DocumentNav filter={filter} onFilterChange={setFilter} />}
            footer={<DocumentCreateLink />}
            labels={RIREKISYO_MESSAGES.shell.sidebar}
            cookieName={SIDEBAR_COOKIE_NAME}
            defaultCollapsed={defaultCollapsed}
            className='print:block print:min-h-0 print:bg-transparent'
            mainClassName='print:block'>
            <PageFrameBar lead={<AppSidebarTrigger />} title={name} titleTag='p' className='md:hidden' />
            <VirtualScroll
                className='flex flex-1 flex-col md:min-h-0 print:block'
                viewportClassName='relative flex flex-1 flex-col focus-visible:-outline-offset-1 max-md:overflow-visible md:min-h-0 print:block print:overflow-visible'>
                <div className='flex shrink-0 grow flex-col print:block'>{children}</div>
            </VirtualScroll>
            <AiAssistant />
        </AppShell>
    )
}
