'use client'

import { useRef, useState, type DragEvent, type FC } from 'react'
import { Loader2, Upload } from 'lucide-react'
import { MAX_UPLOAD_MB } from '@shared/constants/scanner'
import { useI18n } from '@shared/i18n/use-i18n'
import { IMAGE_FORMATS_LABEL } from '@shared/lib/image-format'
import { cn } from '@shared/lib/utils'
import { Button } from '@sharpening/core/components/button'

type PhotoDropzoneProps = {
    onFile: (file: File) => void
    onPick: () => void
    isLoading: boolean
}

export const PhotoDropzone: FC<PhotoDropzoneProps> = ({ onFile, onPick, isLoading }) => {
    const { t } = useI18n()
    const dragDepthRef = useRef(0)
    const [isDragging, setIsDragging] = useState(false)

    const handleDragEnter = (event: DragEvent<HTMLDivElement>) => {
        event.preventDefault()

        if (isLoading) {
            return
        }

        dragDepthRef.current += 1
        setIsDragging(true)
    }

    const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
        event.preventDefault()

        if (isLoading) {
            return
        }

        dragDepthRef.current = Math.max(0, dragDepthRef.current - 1)

        if (dragDepthRef.current === 0) {
            setIsDragging(false)
        }
    }

    const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
        event.preventDefault()
        event.dataTransfer.dropEffect = isLoading ? 'none' : 'copy'
    }

    const handleDrop = (event: DragEvent<HTMLDivElement>) => {
        event.preventDefault()
        dragDepthRef.current = 0
        setIsDragging(false)

        if (isLoading) {
            return
        }

        const file = event.dataTransfer.files.item(0)

        if (file) {
            onFile(file)
        }
    }

    return (
        <div
            aria-busy={isLoading}
            onDragEnter={handleDragEnter}
            onDragLeave={handleDragLeave}
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            className={cn(
                'flex h-full min-h-[380px] flex-col justify-between bg-background p-4 transition-colors sm:p-6',
                isDragging && 'bg-signal/[0.04]',
            )}>
            <div className='flex items-center justify-between text-3xs font-medium tracking-(--sp-tracking-eyebrow) text-muted-foreground uppercase'>
                <span>{t('dropzone.eyebrow')}</span>
                <span className='font-mono'>01</span>
            </div>

            <div className='flex flex-1 flex-col items-center justify-center py-10 text-center'>
                <div className='relative grid size-24 place-items-center'>
                    <span className='absolute left-0 top-0 size-5 border-l border-t border-signal/60' aria-hidden='true' />
                    <span className='absolute right-0 top-0 size-5 border-r border-t border-signal/60' aria-hidden='true' />
                    <span className='absolute bottom-0 right-0 size-5 border-r border-b border-signal/60' aria-hidden='true' />
                    <span className='absolute bottom-0 left-0 size-5 border-b border-l border-signal/60' aria-hidden='true' />
                    {isLoading ? <Loader2 className='size-7 animate-spin text-signal' /> : <Upload className='size-7 text-signal' />}
                </div>

                <p className='mt-7 max-w-[20ch] text-xl leading-tight font-medium tracking-tight sm:text-2xl'>
                    {isLoading ? t('dropzone.preparingTitle') : t('dropzone.title')}
                </p>
                <p className='mt-2 max-w-[34ch] text-2xs leading-5 text-muted-foreground'>
                    {isLoading ? t('dropzone.preparingHint') : t('dropzone.subtitle')}
                </p>
                <Button className='mt-6' size='lg' onClick={onPick} disabled={isLoading}>
                    {isLoading ? <Loader2 className='size-3.5 animate-spin' /> : <Upload className='size-3.5' />}
                    {isLoading ? t('dropzone.preparing') : t('dropzone.select')}
                </Button>
                <p className='mt-4 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-3xs leading-4 tracking-[0.06em] text-muted-foreground uppercase'>
                    <span>{IMAGE_FORMATS_LABEL}</span>
                    <span aria-hidden='true'>·</span>
                    <span className='whitespace-nowrap font-mono'>{t('dropzone.maxSize', { size: MAX_UPLOAD_MB })}</span>
                </p>
            </div>
        </div>
    )
}
