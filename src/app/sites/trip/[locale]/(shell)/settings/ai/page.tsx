import { getLocale, getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { readAiKeys } from '@entities/trip/ai/ai.server'
import { requireUser } from '@entities/trip/auth/session.server'
import { getTripCapabilities } from '@entities/trip/capabilities/capabilities.server'
import { createPageMetadata, NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { AI_SETTINGS_PATH } from '@shared/trip/constants/route'
import { AiSettingsWidget } from '@widgets/trip/ai-settings/ai-settings-widget'

export const generateMetadata = async () => {
    const [locale, t, { ai: isAiEnabled }] = await Promise.all([getLocale(), getTranslations(), getTripCapabilities()])
    const page = { locale, path: AI_SETTINGS_PATH, robots: NO_INDEX_ROBOTS }
    if (!isAiEnabled) return createPageMetadata('trip', { ...page, title: t('metadata.notFound.title') })

    return createPageMetadata('trip', { ...page, title: t('ai.settingsTitle'), description: t('ai.settingsDescription') })
}

const AiSettingsPage = async () => {
    const { ai: isAiEnabled } = await getTripCapabilities()
    if (!isAiEnabled) notFound()
    await requireUser()

    return <AiSettingsWidget keys={await readAiKeys()} />
}

export default AiSettingsPage
