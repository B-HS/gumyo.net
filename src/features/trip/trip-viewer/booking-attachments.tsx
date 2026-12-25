import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { TripBookingAttachment } from '@entities/trip/trip/trip.type'
import { AttachmentImages } from '@features/attachment-images/attachment-images'
import { toAttachmentImage } from '@features/trip/booking-attachment/to-attachment-image'
import { ViewerLink } from '@features/trip/trip-viewer/viewer-link'
import { isSafeLinkUrl } from '@shared/trip/lib/is-safe-link-url'

export type BookingAttachmentsProps = {
    attachments: readonly TripBookingAttachment[]
    storageBaseUrl: string | null
}

export const BookingAttachments: FC<BookingAttachmentsProps> = ({ attachments, storageBaseUrl }) => {
    const t = useTranslations('tripViewer')
    const tCommon = useTranslations('common')

    const fallbackName = t('attachmentAlt')
    const isShownAsImage = ({ kind, url }: TripBookingAttachment) => kind === 'image' && isSafeLinkUrl(url)
    const images = attachments.filter(isShownAsImage)
    const links = attachments.filter((attachment) => !isShownAsImage(attachment))

    return (
        <>
            {images.length > 0 && (
                <AttachmentImages
                    label={fallbackName}
                    images={images.map((image) => toAttachmentImage(image, { storageBaseUrl, fallbackName }))}
                    openLabel={t('attachmentOpen', { name: '{name}' })}
                    fallbackLabel={tCommon('imageFailed')}
                    newTabHint={tCommon('newTab')}
                    hasNames
                />
            )}
            {links.length > 0 && (
                <ul className='flex flex-col gap-2 text-xs'>
                    {links.map(({ id, url, label }) => (
                        <li key={id}>
                            <ViewerLink href={url}>{label || url}</ViewerLink>
                        </li>
                    ))}
                </ul>
            )}
        </>
    )
}
