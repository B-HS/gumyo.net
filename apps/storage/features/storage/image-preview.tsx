'use client'

import { useState } from 'react'
import Image from 'next/image'
import { useQuery } from '@tanstack/react-query'
import { Dialog, DialogClose, DialogContent, DialogTitle } from '@sharpening/core/components/dialog'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { Spinner } from '@sharpening/core/components/spinner'
import { getAssetDetail } from '@entities/drive/api'
import { useT } from '@shared/provider/i18n-provider'
import { useStorageStore } from '@shared/store/storage-store'
import { CloseBarButton } from '@shared/ui/close-bar-button'

const PREVIEW_WIDTH = 1200
const PREVIEW_HEIGHT = 800

const ImagePreview = () => {
    const { previewAsset, setPreview } = useStorageStore()
    const [shownAsset, setShownAsset] = useState(previewAsset)
    const { t } = useT()

    if (previewAsset !== null && previewAsset !== shownAsset) setShownAsset(previewAsset)

    const { data: detail, isLoading } = useQuery({
        queryKey: ['drive', 'preview', shownAsset?.id],
        queryFn: () => (shownAsset ? getAssetDetail(shownAsset.id) : null),
        enabled: previewAsset !== null,
    })

    const name = shownAsset?.originalName ?? ''
    const src = detail?.url ?? shownAsset?.thumbnail ?? null

    const fallback = isLoading ? (
        <Skeleton aria-hidden='true' className='aspect-video w-full max-w-3xl' />
    ) : (
        <p className='text-xs text-muted-foreground'>{t.loadError}</p>
    )

    return (
        <Dialog open={previewAsset !== null} onOpenChange={(isOpen) => !isOpen && setPreview(null, null)}>
            <DialogContent
                hasCloseButton={false}
                aria-describedby={undefined}
                className='max-w-5xl bg-sidebar p-0 sm:h-[90dvh] max-sm:h-dvh max-sm:max-h-dvh max-sm:w-full max-sm:border-0'>
                <div className='flex h-sub-bar shrink-0 items-stretch border-b border-border'>
                    <DialogTitle className='flex min-w-0 flex-1 items-center ps-3 text-xs font-medium'>
                        <span className='truncate leading-normal'>{name}</span>
                    </DialogTitle>
                    {isLoading && (
                        <span className='flex w-10 shrink-0 items-center justify-center border-s border-border'>
                            <Spinner label={t.loading} className='size-3.5' />
                        </span>
                    )}
                    <DialogClose asChild>
                        <CloseBarButton label={t.close} />
                    </DialogClose>
                </div>
                <div className='grid min-h-0 flex-1 place-items-center p-4'>
                    {src ? (
                        <Image
                            src={src}
                            alt={name}
                            width={PREVIEW_WIDTH}
                            height={PREVIEW_HEIGHT}
                            unoptimized
                            className='size-auto max-h-full max-w-full object-contain'
                        />
                    ) : (
                        fallback
                    )}
                </div>
            </DialogContent>
        </Dialog>
    )
}

export { ImagePreview }
