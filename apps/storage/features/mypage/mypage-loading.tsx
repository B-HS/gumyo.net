import { Skeleton } from '@sharpening/core/components/skeleton'

const MyPageLoading = () => {
    return (
        <div className='flex flex-1 flex-col bg-background'>
            <div className='flex h-sub-bar shrink-0 items-center border-b border-border px-4'>
                <Skeleton className='h-3.5 w-20' />
            </div>
            <div className='grid flex-1 grid-cols-1 grid-rows-[auto_minmax(0,1fr)] gap-px lg:grid-rows-1 bg-border lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]'>
                <div className='flex flex-col items-center justify-center gap-3 bg-card p-8'>
                    <Skeleton className='size-16' />
                    <div className='flex flex-col items-center gap-1'>
                        <Skeleton className='h-3.5 w-24' />
                        <Skeleton className='h-3 w-36' />
                    </div>
                </div>
                <div className='flex flex-col justify-between bg-card'>
                    <div className='flex flex-col'>
                        <div className='flex flex-col gap-1 border-b border-border px-4 py-3'>
                            <Skeleton className='h-3.5 w-20' />
                            <Skeleton className='h-3 w-40' />
                        </div>
                        <div className='grid grid-cols-1 gap-4 p-4 md:grid-cols-2'>
                            <div className='flex flex-col gap-2'>
                                <Skeleton className='h-3 w-12' />
                                <Skeleton className='h-8 w-full' />
                            </div>
                            <div className='flex flex-col gap-2'>
                                <Skeleton className='h-3 w-12' />
                                <Skeleton className='h-8 w-full' />
                            </div>
                        </div>
                    </div>
                    <div className='flex justify-end border-t border-border bg-muted/35 p-3'>
                        <Skeleton className='h-8 w-14' />
                    </div>
                </div>
            </div>
        </div>
    )
}

export { MyPageLoading }
