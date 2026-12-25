'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { toast } from 'sonner'
import { saveAnonymousPreferences, useAnonymousPreferences } from '@entities/iidx-rank/preferences/anonymous-preferences.client'
import type { DisplayPreferencesInput } from '@entities/iidx-rank/preferences/preferences.dto'
import { useDisplayPreferences, useSaveDisplayPreferences } from '@entities/iidx-rank/preferences/preferences.query'

type UseCheckerPreferencesOptions = {
    initialUserId: string | null
    initialPreferences: DisplayPreferencesInput
    initialAnonymousPreferences: DisplayPreferencesInput | null
    isAligned: boolean
}

type PreferencesDraft = { userId: string | null; preferences: DisplayPreferencesInput }

/** Display settings of the table: those of the account, or those of the browser for a visitor. A change shows at once and is dropped when it could not be saved. */
export const useCheckerPreferences = ({
    initialUserId,
    initialPreferences,
    initialAnonymousPreferences,
    isAligned,
}: UseCheckerPreferencesOptions) => {
    const [draft, setDraft] = useState<PreferencesDraft | null>(null)
    const t = useTranslations('display')
    const isAuthenticated = isAligned && initialUserId !== null
    const anonymous = useAnonymousPreferences(initialAnonymousPreferences)
    const { data, isError, isPending, refetch } = useDisplayPreferences(initialUserId ?? '', isAuthenticated)
    const accountSave = useSaveDisplayPreferences(initialUserId ?? '')

    const isLoading = !isAligned || (isAuthenticated ? isPending : !anonymous.isReady)
    const isLoadFailed = isAuthenticated && data === undefined && isError
    const stored = isAuthenticated ? (data?.preferences ?? initialPreferences) : anonymous.preferences

    const preview = (preferences: DisplayPreferencesInput) => setDraft({ userId: initialUserId, preferences })
    const dropDraft = (saved: DisplayPreferencesInput) => setDraft((current) => (current?.preferences === saved ? null : current))

    const save = (preferences: DisplayPreferencesInput) => {
        if (isLoading || isLoadFailed) return
        if (!isAuthenticated) {
            if (!saveAnonymousPreferences(preferences)) toast.error(t('storageError'))
            setDraft(null)
            return
        }

        preview(preferences)
        accountSave.mutate(preferences, { onSettled: () => dropDraft(preferences) })
    }

    return {
        preferences: draft?.userId === initialUserId ? draft.preferences : stored,
        isLoading,
        isLoadFailed,
        isSaving: accountSave.isPending,
        preview,
        save,
        retry: () => refetch(),
    }
}
