import { Skeleton } from '@sharpening/core/components/skeleton'
import { GridSkeleton } from '@/features/storage/file-grid/grid-skeleton'
import { TreeSkeleton } from '@/features/storage/file-tree/tree-skeleton'
import { STORAGE_SHELL_CLASS } from '@/features/storage/storage-shell'

const VIEW_TOGGLE_CELL_COUNT = 2
const BAR_ICON_CELL_COUNT = 4
const GRID_SKELETON_CELL_COUNT = 12
const GRID_SKELETON_ZOOM_LEVEL = 3

const StorageLoading = () => (
    <div aria-busy='true' className={STORAGE_SHELL_CLASS}>
        <aside className='hidden w-rail shrink-0 flex-col border-e border-sidebar-border bg-sidebar md:flex'>
            <div className='flex h-sub-bar shrink-0 items-stretch border-b border-sidebar-border'>
                <div className='flex min-w-0 flex-1 items-center gap-2 ps-3 pe-2'>
                    <Skeleton className='size-4 shrink-0' />
                    <Skeleton className='h-3 w-10' />
                </div>
                <div className='flex shrink-0 items-center gap-1.5 border-s border-sidebar-border px-3'>
                    <Skeleton className='size-3.5 shrink-0' />
                    <Skeleton className='h-3 w-8.5' />
                </div>
            </div>
            <div className='min-h-0 flex-1 overflow-hidden py-1'>
                <TreeSkeleton />
            </div>
            <div className='flex h-sub-bar shrink-0 flex-col justify-center gap-1.5 border-t border-sidebar-border px-3'>
                <Skeleton className='h-3 w-24' />
                <Skeleton className='h-1.5 w-full' />
            </div>
        </aside>

        <section className='@container/content flex min-w-0 flex-1 flex-col'>
            <div className='flex h-sub-bar shrink-0 items-stretch border-b border-border bg-background'>
                <div className='flex w-10 shrink-0 items-center justify-center border-e border-border md:hidden'>
                    <Skeleton className='size-3.5' />
                </div>
                <div className='flex min-w-0 flex-1 items-center ps-3'>
                    <Skeleton className='h-3 w-24' />
                </div>
                <div className='flex shrink-0 items-stretch border-s border-border'>
                    {Array.from({ length: VIEW_TOGGLE_CELL_COUNT }, (_, index) => (
                        <div key={index} className='flex items-center justify-center border-e border-border px-2.5 last:border-e-0 md:w-10 md:px-0'>
                            <Skeleton className='size-3.5' />
                        </div>
                    ))}
                </div>
                {Array.from({ length: BAR_ICON_CELL_COUNT }, (_, index) => (
                    <div key={index} className='flex w-10 shrink-0 items-center justify-center border-s border-border'>
                        <Skeleton className='size-3.5' />
                    </div>
                ))}
                <div className='flex min-w-10 shrink-0 items-center justify-center gap-1.5 border-s border-border px-3 @3xl/content:min-w-20'>
                    <Skeleton className='size-3.5 shrink-0' />
                    <Skeleton className='hidden h-3 w-8 @3xl/content:block' />
                </div>
            </div>

            <div className='min-h-0 flex-1 overflow-hidden p-3'>
                <GridSkeleton cellCount={GRID_SKELETON_CELL_COUNT} zoomLevel={GRID_SKELETON_ZOOM_LEVEL} />
            </div>
        </section>
    </div>
)

export { StorageLoading }
