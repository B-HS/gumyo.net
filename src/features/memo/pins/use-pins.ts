'use client'

import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { useMemoSettings } from '@features/memo/memo-store/use-memo-settings'

const MAX_PINS = 30
const NOTHING: readonly string[] = []

/** The views that the user has pinned to the sidebar, as addresses within the app. They are the same on every device. */
export const usePins = () => {
    const t = useTranslations('memo')
    const { settings } = useMemoState()
    const { changeSettings } = useMemoSettings()

    const pins = settings.client.pins ?? NOTHING

    const toggle = (href: string) => {
        if (pins.includes(href)) return changeSettings({ client: { pins: pins.filter((pin) => pin !== href) } })
        if (pins.length >= MAX_PINS) return void toast.error(t('pinView.full'))
        return changeSettings({ client: { pins: [...pins, href] } })
    }

    return { pins, isPinned: (href: string) => pins.includes(href), toggle }
}
