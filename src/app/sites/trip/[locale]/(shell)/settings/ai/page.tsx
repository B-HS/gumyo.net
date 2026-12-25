import { getLocale, getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { listAiKeys } from '@entities/trip/ai/ai-key.repository'
import { requireUser } from '@entities/trip/auth/session.server'
import { createPageMetadata, NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { AI_SETTINGS_PATH } from '@shared/trip/constants/route'
import { isAiCapabilityEnabled } from '@shared/trip/server/ai-capabilities'
import { AiSettingsWidget } from '@widgets/trip/ai-settings/ai-settings-widget'

export const generateMetadata = async () => {
    const [locale, t] = await Promise.all([getLocale(), getTranslations()])
    const page = { locale, path: AI_SETTINGS_PATH, robots: NO_INDEX_ROBOTS }
    if (!isAiCapabilityEnabled()) return createPageMetadata('trip', { ...page, title: t('metadata.notFound.title') })

    return createPageMetadata('trip', { ...page, title: t('ai.settingsTitle'), description: t('ai.settingsDescription') })
}

const AiSettingsPage = async () => {
    if (!isAiCapabilityEnabled()) notFound()
    const user = await requireUser()

    return <AiSettingsWidget keys={await listAiKeys(user.id)} />
}

export default AiSettingsPage
