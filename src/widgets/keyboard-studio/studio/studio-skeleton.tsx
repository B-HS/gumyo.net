import type { FC } from 'react'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { cn } from '@sharpening/core/lib/cn'
import { EditorSkeleton } from '@features/keyboard-studio/editor-skeleton/editor-skeleton'
import { StatusBar } from '@features/keyboard-studio/status-bar/status-bar'
import { getSiteConfig } from '@shared/constants/site'
import { BrandLink } from '@shared/ui/brand-link'
import { LoadingRegion } from '@shared/ui/loading-region'
import { SiteHeader } from '@shared/ui/site-header'

const HEADER_CELLS = [
    { id: 'preset', cellClassName: 'w-28 sm:w-36', barClassName: 'w-20' },
    { id: 'import', cellClassName: 'w-10 sm:w-20', barClassName: 'w-4 sm:w-12' },
    { id: 'export', cellClassName: 'w-10 sm:w-23', barClassName: 'w-4 sm:w-14' },
    { id: 'theme', cellClassName: 'w-10', barClassName: 'w-4' },
] as const

/** Loading screen with the header and the panes at the places they take in the studio. */
export const StudioSkeleton: FC = () => (
    <div data-slot='studio-skeleton' className='flex h-dvh flex-col overflow-hidden bg-background text-foreground'>
        <SiteHeader
            brand={
                <h1 className='flex shrink-0'>
                    <BrandLink name={getSiteConfig('keyboard-studio').name} />
                </h1>
            }
            end={HEADER_CELLS.map(({ id, cellClassName, barClassName }) => (
                <div key={id} className={cn('flex items-center justify-center border-s border-border', cellClassName)}>
                    <Skeleton className={cn('h-3.5', barClassName)} />
                </div>
            ))}
        />
        <LoadingRegion label='Loading studio' className='flex min-h-0 flex-1 flex-col lg:flex-row'>
            <div className='flex min-h-0 flex-col border-border bg-card max-lg:h-[40%] max-lg:border-b lg:w-[32%] lg:border-e'>
                <div className='flex h-sub-bar shrink-0 items-center justify-between border-b border-border px-3.5'>
                    <Skeleton className='h-3.5 w-20' />
                    <Skeleton className='h-3.5 w-14' />
                </div>
                <EditorSkeleton className='min-h-0 flex-1 overflow-hidden px-3 py-2' />
                <StatusBar>
                    <Skeleton className='h-3 w-32' />
                </StatusBar>
            </div>
            <div className='flex min-h-0 min-w-0 flex-1 flex-col'>
                <div className='flex h-sub-bar shrink-0 items-center justify-between border-b border-border bg-card px-3.5'>
                    <Skeleton className='h-3.5 w-56' />
                    <Skeleton className='h-3 w-32 max-sm:hidden' />
                </div>
                <div className='flex h-sub-bar shrink-0 items-center border-b border-border bg-card px-3.5'>
                    <Skeleton className='h-3.5 w-64' />
                </div>
                <div className='flex min-h-0 flex-1 flex-col lg:flex-row'>
                    <Skeleton className='min-h-48 flex-1' />
                    <div className='h-36 shrink-0 border-border bg-card max-lg:border-t lg:h-auto lg:w-72 lg:border-s' />
                </div>
                <StatusBar>
                    <Skeleton className='h-3 w-40' />
                </StatusBar>
            </div>
        </LoadingRegion>
    </div>
)
