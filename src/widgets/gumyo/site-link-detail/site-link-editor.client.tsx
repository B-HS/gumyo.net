'use client'

import { type FC, useState } from 'react'
import type { AdminSiteSettings } from '@entities/site-settings/site-settings.schema'
import { findSiteLink } from '@widgets/gumyo/site-link-detail/change-site-link'
import { SiteLinkForm } from '@widgets/gumyo/site-link-detail/site-link-form.client'
import { SiteLinkMissing } from '@widgets/gumyo/site-link-detail/site-link-missing'

export type SiteLinkEditorProps = { settings: AdminSiteSettings; linkId: number; canWrite: boolean; canDelete: boolean }

/**
 * Keeps the link that the screen was opened with. A save renders the page again, and a link that was deleted or got a new number would
 * otherwise turn into the missing notice before the next screen opens.
 */
export const SiteLinkEditor: FC<SiteLinkEditorProps> = ({ settings, linkId, canWrite, canDelete }) => {
    const [initial] = useState(() => ({ settings, link: findSiteLink(settings, linkId) }))
    const [isMissing, setIsMissing] = useState(false)

    if (initial.link === null || isMissing) return <SiteLinkMissing />

    return (
        <SiteLinkForm
            initialSettings={initial.settings}
            initialLink={initial.link}
            linkId={linkId}
            canWrite={canWrite}
            canDelete={canDelete}
            onMissing={() => setIsMissing(true)}
        />
    )
}
