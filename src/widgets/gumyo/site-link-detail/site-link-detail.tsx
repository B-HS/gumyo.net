import 'server-only'
import type { FC } from 'react'
import { getAdminSiteSettings } from '@entities/site-settings/site-settings'
import { SiteLinkEditor } from '@widgets/gumyo/site-link-detail/site-link-editor.client'

type SiteLinkDetailProps = { linkId: number; canWrite: boolean; canDelete: boolean }

export const SiteLinkDetail: FC<SiteLinkDetailProps> = async ({ linkId, canWrite, canDelete }) => {
    const settings = await getAdminSiteSettings()

    return <SiteLinkEditor key={linkId} settings={settings} linkId={linkId} canWrite={canWrite} canDelete={canDelete} />
}
