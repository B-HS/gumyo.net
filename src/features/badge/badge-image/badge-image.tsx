'use client'

import { TriangleAlert } from 'lucide-react'
import { type FC, useRef } from 'react'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { ActionAlert } from '@shared/ui/action-alert'
import { LoadError } from '@shared/ui/load-error'
import { LoadingRegion } from '@shared/ui/loading-region'
import { RefreshRegion } from '@shared/ui/refresh-region'

type BadgeImageProps = {
    path: string | null
    label: string
    width: number
    height: number
    displayScale: number
    variant: 'inline' | 'stage'
    isRefreshing: boolean
    isComplete: boolean
    problem: string | null
    problemDescription?: string
    onRetry: () => void | Promise<unknown>
}

export const BadgeImage: FC<BadgeImageProps> = ({
    path,
    label,
    width,
    height,
    displayScale,
    variant,
    isRefreshing,
    isComplete,
    problem,
    problemDescription,
    onRetry,
}) => {
    const stageRef = useRef<HTMLDivElement>(null)

    const size = { width: width * displayScale, aspectRatio: `${width} / ${height}` }
    const picture = path && (
        <RefreshRegion isRefreshing={isRefreshing} className='flex max-w-full'>
            <img src={path} alt={label} style={size} className='h-auto max-w-full object-contain' />
        </RefreshRegion>
    )

    if (variant === 'inline') {
        if (picture) return picture
        if (problem === null) return <Skeleton className='max-w-full' style={size} />

        return (
            <span
                title={problem}
                className='flex h-6 max-w-full items-center gap-1.5 border border-dashed border-destructive px-2 text-2xs text-muted-foreground'>
                <TriangleAlert aria-hidden='true' className='size-3 shrink-0 text-destructive' />
                <span className='truncate'>{label}</span>
            </span>
        )
    }

    return (
        <div ref={stageRef} role='group' aria-label={label} tabIndex={-1} className='flex w-full min-w-0 flex-col items-center gap-4 outline-none'>
            {picture}
            {picture && !isComplete ? (
                <ActionAlert
                    variant='warning'
                    icon={<TriangleAlert />}
                    description='The font or the icon could not be loaded, so a stand-in is shown.'
                    className='mx-auto max-w-md'
                />
            ) : null}
            {!picture && problem !== null ? (
                <LoadError
                    title={problem}
                    description={problemDescription}
                    retryLabel='Try again'
                    nextFocusRef={stageRef}
                    onRetry={onRetry}
                    className='w-full max-w-md p-0'
                />
            ) : null}
            {!picture && problem === null ? (
                <LoadingRegion label='Loading the picture' className='flex w-full justify-center'>
                    <Skeleton className='max-w-full' style={size} />
                </LoadingRegion>
            ) : null}
        </div>
    )
}
