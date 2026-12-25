import 'server-only'
import { getAdminSiteSettings } from '@entities/site-settings/site-settings'
import { SiteSettingsEditor, type SiteSettingsEditorProps } from '@widgets/gumyo/site-settings/site-settings-editor.client'

type SiteSettingsProps = Pick<SiteSettingsEditorProps, 'canDelete'>

export const SiteSettings = async ({ canDelete }: SiteSettingsProps) => (
    <SiteSettingsEditor initial={await getAdminSiteSettings()} canDelete={canDelete} />
)
