import type { FC, PropsWithChildren, ReactNode } from 'react'
import { VirtualScroll } from '@sharpening/core/components/virtual-scroll'
import { cn } from '@sharpening/core/lib/cn'
import { AppSidebarTrigger } from '@features/app-shell/app-sidebar-trigger'
import { PageFrameBar } from '@features/app-shell/page-frame-bar'
import type { LinkComponentType } from '@shared/ui/link-component.type'
import type { PageBarProps } from '@shared/ui/page-bar'
import { PageBarBack, type PageBarBackProps } from '@shared/ui/page-bar-back'

export type PageFrameProps = PropsWithChildren<
    Pick<PageBarProps, 'title' | 'titleId' | 'titleTag' | 'count' | 'description' | 'end'> & {
        back?: Pick<PageBarBackProps, 'href' | 'label'>
        trail?: ReactNode
        toolbar?: ReactNode
        bottom?: ReactNode
        linkComponent?: LinkComponentType
        contentClassName?: string
        scrollKey?: string
    }
>

/**
 * Screen with a title bar. Inside `AppShell` only the content scrolls from 768px, below that and in a public frame the document does.
 * `contentClassName` reaches the scroll area. Give a list its page and filters as `scrollKey`: a new value remounts the content at the top.
 */
export const PageFrame: FC<PageFrameProps> = ({ back, trail, toolbar, bottom, linkComponent, contentClassName, scrollKey, children, ...bar }) => (
    <div data-slot='page-frame' className='flex min-w-0 flex-1 flex-col md:min-h-0'>
        <PageFrameBar
            {...bar}
            lead={
                <>
                    <AppSidebarTrigger />
                    {back ? <PageBarBack {...back} variant='icon' linkComponent={linkComponent} /> : null}
                </>
            }>
            {trail}
        </PageFrameBar>
        {toolbar}
        <VirtualScroll
            key={scrollKey}
            className='flex flex-1 flex-col md:min-h-0'
            viewportClassName={cn(
                'relative flex flex-1 flex-col focus-visible:-outline-offset-1 max-md:overflow-visible md:min-h-0 print:overflow-visible',
                contentClassName,
            )}>
            <div data-slot='page-frame-content' className='flex shrink-0 grow flex-col overflow-y-clip'>
                <div className='-mb-px flex grow flex-col'>{children}</div>
            </div>
        </VirtualScroll>
        {bottom}
    </div>
)
