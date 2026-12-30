'use client'

import { z } from 'zod'
import { TEXT_SIZES, type TextSize, WHOLE_ZOOM } from '@features/memo/page-look/text-scale'
import { removeStoredValue, useStoredValue, writeStoredValue } from '@shared/hooks/use-stored-value'

export const PAGE_THEMES = ['system', 'light', 'dark'] as const
export const ZOOM = { min: 60, max: 240, step: 10 } as const

const VIEW_KEY_PREFIX = 'memo:page-view:'
const TEXT_SIZE_KEY = 'memo:text-size'

const viewSchema = z.object({
    theme: z.enum(PAGE_THEMES).catch('system'),
    zoom: z.number().min(ZOOM.min).max(ZOOM.max).catch(WHOLE_ZOOM),
})
const textSizeSchema = z.enum(TEXT_SIZES).catch('normal')

export type PageTheme = (typeof PAGE_THEMES)[number]
export type PageView = z.infer<typeof viewSchema>

const USUAL_VIEW: PageView = { theme: 'system', zoom: WHOLE_ZOOM }

const readView = (stored: string | null) => {
    if (stored === null) return USUAL_VIEW
    try {
        return viewSchema.parse(JSON.parse(stored))
    } catch {
        return USUAL_VIEW
    }
}

/** How one memo is shown on this device alone. The hub keeps nothing of it. */
export const usePageView = (pageId: string) => {
    const key = `${VIEW_KEY_PREFIX}${pageId}`
    const view = readView(useStoredValue(key))

    const changeView = (changes: Partial<PageView>) => {
        const next = { ...view, ...changes }
        if (next.theme === USUAL_VIEW.theme && next.zoom === USUAL_VIEW.zoom) removeStoredValue(key)
        else writeStoredValue(key, JSON.stringify(next))
    }

    return { view, changeView }
}

/** How large the text of every memo is on this device. */
export const useTextSize = () => {
    const textSize = textSizeSchema.parse(useStoredValue(TEXT_SIZE_KEY) ?? undefined)
    return { textSize, changeTextSize: (next: TextSize) => void writeStoredValue(TEXT_SIZE_KEY, next) }
}
