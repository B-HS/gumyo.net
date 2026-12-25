import type { FC } from 'react'
import type { TripInfoBlock } from '@entities/trip/trip/trip.type'
import { ViewerLink } from '@features/trip/trip-viewer/viewer-link'

export type InfoBlockTextProps = { block: TripInfoBlock }

export const InfoBlockText: FC<InfoBlockTextProps> = ({ block: { emphasis, text, linkUrl, linkLabel } }) => (
    <>
        {emphasis && <strong className='font-medium'>{emphasis}</strong>}
        {emphasis && text && ' '}
        {text}
        {(emphasis || text) && linkUrl && linkLabel && ' '}
        {linkUrl && linkLabel && <ViewerLink href={linkUrl}>{linkLabel}</ViewerLink>}
    </>
)
