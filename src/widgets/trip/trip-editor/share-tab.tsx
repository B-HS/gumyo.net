'use client'

import type { FC } from 'react'
import { MembersPanel } from '@features/trip/members-panel/members-panel'
import { SharePanel } from '@features/trip/share-panel/share-panel'
import { TransferPanel } from '@features/trip/share-panel/transfer-panel'
import { toShareDefaults } from '@widgets/trip/trip-editor/trip-editor.mapper'
import type { TripEditorTabProps } from '@widgets/trip/trip-editor/trip-editor.type'

export const ShareTab: FC<TripEditorTabProps> = ({ tripId, detail }) => {
    const isOwner = detail.viewerRole === 'owner'

    return (
        <>
            {isOwner ? <SharePanel tripId={tripId} defaultValues={toShareDefaults(detail)} savedSlug={detail.shareSlug} /> : null}
            <TransferPanel tripId={tripId} shareSlug={detail.shareSlug} />
            {isOwner ? <MembersPanel tripId={tripId} /> : null}
        </>
    )
}
