'use client'

import { type FC, useState } from 'react'
import { ImageLightbox } from '@sharpening/core/components/image-lightbox'
import { MediaImage } from '@sharpening/core/components/media-image'
import { cn } from '@sharpening/core/lib/cn'
import { formatLabel } from '@sharpening/core/lib/labels'
import type { getImageSource } from '@shared/lib/image/get-image-source'

export type AttachmentImage = { id: string; url: string; name: string; thumbnail?: ReturnType<typeof getImageSource> }

export type AttachmentImagesProps = {
    label: string
    images: readonly AttachmentImage[]
    openLabel: string
    fallbackLabel: string
    hasNames?: boolean
    newTabHint?: string
    className?: string
}

/**
 * Small square images that open in a lightbox. `openLabel` holds `{name}`.
 * With `hasNames` each name links to the original and is shown in the lightbox, and a printed page shows the name and the address instead of the image.
 */
export const AttachmentImages: FC<AttachmentImagesProps> = ({ label, images, openLabel, fallbackLabel, hasNames = false, newTabHint, className }) => {
    const [openIndex, setOpenIndex] = useState<number | null>(null)

    return (
        <>
            <ul
                data-slot='attachment-images'
                aria-label={label}
                className={cn('grid grid-cols-4 gap-2 sm:flex sm:flex-wrap', hasNames && 'print:flex print:flex-col', className)}>
                {images.map(({ id, url, name, thumbnail }, index) => (
                    <li key={id} className={cn('flex min-w-0 flex-col gap-1 sm:w-24 3xl:w-32', hasNames && 'print:w-auto')}>
                        <button
                            type='button'
                            aria-label={formatLabel(openLabel, { name })}
                            onClick={() => setOpenIndex(index)}
                            className={cn(
                                'aspect-square w-full overflow-hidden border border-border bg-background transition-opacity outline-none hover:opacity-85 focus-visible:border-ring',
                                hasNames && 'print:hidden',
                            )}>
                            <MediaImage
                                {...(thumbnail ?? { src: url })}
                                alt=''
                                fallbackLabel={fallbackLabel}
                                containerClassName='size-full min-h-0 [&[role=img]]:p-1'
                                className='absolute inset-0 size-full object-cover opacity-100'
                            />
                        </button>
                        {hasNames ? (
                            <>
                                <a
                                    href={url}
                                    target='_blank'
                                    rel='noopener noreferrer'
                                    title={name}
                                    className='relative text-2xs leading-4 text-muted-foreground hover:text-foreground hover:underline print:hidden'>
                                    <span className='block truncate'>{name}</span>
                                    {newTabHint ? <span className='sr-only'> {newTabHint}</span> : null}
                                </a>
                                <p className='hidden text-xs break-all text-muted-foreground print:block'>{`${name}: ${url}`}</p>
                            </>
                        ) : null}
                    </li>
                ))}
            </ul>
            <ImageLightbox
                images={images.map(({ id, url, name }) => ({ id, url, alt: name, caption: hasNames ? name : undefined }))}
                initialIndex={openIndex ?? 0}
                isOpen={openIndex !== null}
                onOpenChange={(isOpen) => !isOpen && setOpenIndex(null)}
            />
        </>
    )
}
