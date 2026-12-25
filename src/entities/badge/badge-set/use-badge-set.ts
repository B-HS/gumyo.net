'use client'

import { z } from 'zod'
import { type Badge, badgeSchema } from '@entities/badge/badge-set/badge.schema'
import { STARTER_BADGES } from '@entities/badge/badge-set/starter-badges.constant'
import { useIsHydrated } from '@shared/hooks/use-is-hydrated'
import { readStoredValue, removeStoredValue, useStoredValue, writeStoredValue } from '@shared/hooks/use-stored-value'
import { parseStoredJson } from '@shared/lib/parse-stored-json'

const STORAGE_KEY = 'badge:set:v1'
const STORAGE_VERSION = 1
const BADGE_FIELDS = badgeSchema.keyof().options

const storedSetSchema = z.object({ version: z.literal(STORAGE_VERSION), badges: z.array(z.unknown()) })

const parseBadges = (value: string | null): readonly Badge[] =>
    parseStoredJson(value, storedSetSchema)?.badges.flatMap((badge) => badgeSchema.safeParse(badge).data ?? []) ?? STARTER_BADGES

const isStarterSet = (badges: readonly Badge[]) =>
    badges.length === STARTER_BADGES.length &&
    badges.every((badge, index) => BADGE_FIELDS.every((field) => badge[field] === STARTER_BADGES[index]?.[field]))

const changeBadges = (change: (badges: readonly Badge[]) => readonly Badge[]) => {
    const badges = change(parseBadges(readStoredValue(STORAGE_KEY)))
    writeStoredValue(STORAGE_KEY, JSON.stringify({ version: STORAGE_VERSION, badges }))
}

const startOver = () => removeStoredValue(STORAGE_KEY)

/** The badges kept in this browser. `isReady` is `false` until the stored set has been read, and `badges` is the starter set until then. */
export const useBadgeSet = () => {
    const isReady = useIsHydrated()
    const badges = parseBadges(useStoredValue(STORAGE_KEY))

    return { badges, isReady, isStarter: isStarterSet(badges), changeBadges, startOver }
}
