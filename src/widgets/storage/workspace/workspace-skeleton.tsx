'use client'

import type { FC } from 'react'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { FileGridSkeleton } from '@features/storage/file-grid/file-grid-skeleton'
import { FolderTreeSkeleton } from '@features/storage/folder-tree/folder-tree-skeleton'

const TOOL_CELL_COUNT = 6
const GRID_CELL_COUNT = 8
const GRID_ZOOM_LEVEL = 3

/** Stands in for the workspace while the server reads the drive. */
export const WorkspaceSkeleton: FC = () => (
    <main className='flex h-viewport-body min-h-0 overflow-hidden bg-background'>
        <div className='hidden w-rail shrink-0 flex-col border-e border-sidebar-border bg-sidebar md:flex'>
            <div className='flex h-sub-bar shrink-0 items-stretch border-b border-sidebar-border'>
                <div className='flex min-w-0 flex-1 items-center gap-2 px-3'>
                    <Skeleton className='size-4 shrink-0' />
                    <Skeleton className='h-3 w-10' />
                </div>
                <div className='flex min-w-20 shrink-0 items-center justify-center border-s border-sidebar-border px-3'>
                    <Skeleton className='h-3 w-12' />
                </div>
            </div>
            <div className='min-h-0 flex-1 overflow-hidden py-1'>
                <FolderTreeSkeleton />
            </div>
            <div className='flex h-sub-bar shrink-0 flex-col justify-center gap-1.5 border-t border-sidebar-border px-3'>
                <Skeleton className='h-3 w-24' />
                <Skeleton className='h-1.5 w-full' />
            </div>
        </div>
        <div className='@container/content flex min-w-0 flex-1 flex-col'>
            <div className='flex h-sub-bar shrink-0 items-stretch border-b border-border bg-card'>
                <div className='flex w-10 shrink-0 items-center justify-center border-e border-border md:hidden'>
                    <Skeleton className='size-4' />
                </div>
                <div className='flex min-w-0 flex-1 items-center px-3'>
                    <Skeleton className='h-3 w-24 max-w-full' />
                </div>
                {Array.from({ length: TOOL_CELL_COUNT }, (_, index) => (
                    <div key={index} className='flex w-10 shrink-0 items-center justify-center border-s border-border'>
                        <Skeleton className='size-3.5' />
                    </div>
                ))}
                <div className='flex w-10 shrink-0 items-center justify-center border-s border-border @3xl/content:w-20'>
                    <Skeleton className='size-3.5' />
                </div>
            </div>
            <div className='min-h-0 flex-1 overflow-hidden'>
                <FileGridSkeleton zoomLevel={GRID_ZOOM_LEVEL} count={GRID_CELL_COUNT} />
            </div>
        </div>
    </main>
)
