'use client'

import { Camera } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useId, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Spinner } from '@sharpening/core/components/spinner'
import { useCamera } from '@features/memo/scan/use-camera'
import { usePaperWatch } from '@features/memo/scan/use-paper-watch'
import { EmptyState } from '@shared/ui/empty-state'
import { LoadingRegion } from '@shared/ui/loading-region'
import { SwitchField } from '@shared/ui/switch-field'

type ScanCameraProps = {
    onTake: (source: CanvasImageSource, width: number, height: number) => void
    /** Opens pictures instead. */
    onPick: () => void
}

/** The view of the camera with the paper that is found in it. */
export const ScanCamera: FC<ScanCameraProps> = ({ onTake, onPick }) => {
    const id = useId()
    const [isAutomatic, setIsAutomatic] = useState(true)

    const t = useTranslations('memo')
    const { videoRef, status } = useCamera()

    const take = () => {
        const video = videoRef.current
        if (video !== null && video.videoWidth > 0) onTake(video, video.videoWidth, video.videoHeight)
    }

    const { corners, size } = usePaperWatch({ videoRef, isWatching: status === 'ready', isAutomatic, onStill: take })

    if (status === 'refused' || status === 'missing')
        return (
            <div className='grid h-full place-items-center'>
                <EmptyState
                    title={t(status === 'refused' ? 'scanRefusedTitle' : 'scanMissingTitle')}
                    description={t(status === 'refused' ? 'scanRefusedDescription' : 'scanMissingDescription')}
                    icon={<Camera />}
                    action={
                        <Button type='button' size='sm' onClick={onPick}>
                            {t('scanPick')}
                        </Button>
                    }
                />
            </div>
        )

    return (
        <div className='flex h-full flex-col'>
            <div className='relative min-h-0 flex-1 bg-black'>
                <video ref={videoRef} muted playsInline aria-label={t('scanView')} className='size-full object-contain' />
                {corners === null || size === null ? null : (
                    <svg aria-hidden='true' viewBox={`0 0 ${size.width} ${size.height}`} className='absolute inset-0 size-full'>
                        <polygon
                            data-slot='scan-paper'
                            points={corners.map(({ x, y }) => `${x * size.width},${y * size.height}`).join(' ')}
                            vectorEffect='non-scaling-stroke'
                            className='fill-signal/20 stroke-signal stroke-2'
                        />
                    </svg>
                )}
                {status === 'starting' ? (
                    <LoadingRegion label={t('scanStarting')} className='absolute inset-0 grid place-items-center text-white'>
                        <Spinner aria-hidden='true' className='text-current' />
                    </LoadingRegion>
                ) : null}
            </div>
            <div className='flex shrink-0 items-center justify-between gap-4 border-t border-border bg-card px-4 py-2'>
                <SwitchField id={`${id}-auto`} label={t('scanAutomatic')} checked={isAutomatic} onCheckedChange={setIsAutomatic} />
                <Button type='button' size='sm' disabled={status !== 'ready'} onClick={take}>
                    <Camera aria-hidden='true' />
                    {t('scanTake')}
                </Button>
            </div>
        </div>
    )
}
