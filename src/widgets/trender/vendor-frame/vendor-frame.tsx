import type { FC, PropsWithChildren } from 'react'
import { PageBar } from '@shared/ui/page-bar'
import { RefreshButton, type RefreshButtonProps } from '@widgets/trender/refresh-button/refresh-button.client'
import { VendorNav } from '@widgets/trender/vendor-nav/vendor-nav.client'

export type VendorFrameProps = PropsWithChildren<{ title: string; refreshTarget: RefreshButtonProps['target'] }>

/** Title bar over the full width, with the company menu and the content below it. The content fades while the menu opens another screen. */
export const VendorFrame: FC<VendorFrameProps> = ({ title, refreshTarget, children }) => (
    <>
        <PageBar eyebrow='COMPANIES' title={title} end={<RefreshButton target={refreshTarget} />} />
        <div className='flex flex-1 flex-col lg:flex-row'>
            <VendorNav className='peer/vendor-nav shrink-0 bg-sidebar text-sidebar-foreground lg:w-rail lg:border-e lg:border-sidebar-border' />
            <div className='flex min-w-0 flex-1 flex-col transition-opacity duration-150 ease-standard peer-has-[[data-nav-pending]]/vendor-nav:opacity-60'>
                {children}
            </div>
        </div>
    </>
)
