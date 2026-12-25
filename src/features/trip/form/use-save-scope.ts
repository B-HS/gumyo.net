'use client'

import { useTranslations } from 'next-intl'
import { createContext, use, useRef, useState } from 'react'
import { toast } from 'sonner'
import { type RegisteredForm, saveChangedForms, type SaveFailure } from '@features/trip/form/save-changed-forms'
import { commitFocusedInput } from '@shared/lib/commit-focused-input'
import type { SaveStatus } from '@shared/ui/save-bar'

export type SaveScope = {
    status: SaveStatus
    savedAt: Date | null
    failedLabels: readonly string[]
    hasForms: boolean
    hasUnsavedInput: boolean
    isBlocked: boolean
    pendingAction: (() => void) | null
    register: (form: RegisteredForm) => void
    unregister: (id: string) => void
    /** Saves the forms with changes. With `formId` it saves only that form. */
    save: (formId?: string) => Promise<void>
    reset: () => void
    /** Runs the action at once, or after the leave dialog when there is unsaved input. */
    requestLeave: (action: () => void) => void
    setPendingAction: (action: (() => void) | null) => void
}

type SaveState = Pick<SaveScope, 'savedAt'> & {
    forms: readonly RegisteredForm[]
    failures: readonly SaveFailure[]
    isSaving: boolean
    isInputRefused: boolean
}

const BLOCKED_TOAST_ID = 'trip-form-blocked'

const getSaveStatus = ({ forms, failures, isSaving, isInputRefused, savedAt }: SaveState): SaveStatus => {
    if (isSaving) return 'saving'
    if (isInputRefused) return 'invalid'
    if (!forms.some(({ isDirty }) => isDirty)) return savedAt ? 'saved' : 'clean'
    if (failures.some(({ result }) => result === 'conflict')) return 'conflict'
    if (forms.some(({ isDirty, isInvalid }) => isDirty && isInvalid)) return 'invalid'

    return failures.some(({ result }) => result === 'failed') ? 'failed' : 'dirty'
}

/**
 * Holds the save state shared by every form under one `FormScope`. The screen that switches tabs calls it and passes the result to `FormScope`.
 */
export const useSaveScope = (): SaveScope => {
    const formsRef = useRef<ReadonlyMap<string, RegisteredForm>>(new Map())
    const isSavingRef = useRef(false)

    const [forms, setForms] = useState<readonly RegisteredForm[]>([])
    const [failures, setFailures] = useState<readonly SaveFailure[]>([])
    const [isSaving, setIsSaving] = useState(false)
    const [isInputRefused, setIsInputRefused] = useState(false)
    const [savedAt, setSavedAt] = useState<Date | null>(null)
    const [pendingAction, setPendingActionState] = useState<(() => void) | null>(null)

    const t = useTranslations('saveBar')
    const openFailures = failures.filter(({ id }) => forms.some((form) => form.id === id && form.isDirty))

    const updateForms = (nextForms: ReadonlyMap<string, RegisteredForm>) => {
        formsRef.current = nextForms
        setForms([...nextForms.values()])
    }

    const register = (form: RegisteredForm) => {
        updateForms(new Map(formsRef.current).set(form.id, form))
        setIsInputRefused(false)
    }

    const unregister = (id: string) => {
        updateForms(new Map([...formsRef.current].filter(([formId]) => formId !== id)))
        setIsInputRefused(false)
    }

    const save = async (formId?: string) => {
        if (isSavingRef.current) return

        const isAccepted = commitFocusedInput()
        setIsInputRefused(!isAccepted)
        if (!isAccepted) return

        const targets = [...formsRef.current.values()].filter(({ id }) => formId === undefined || id === formId)
        if (targets.some((form) => form.isBlocked)) {
            toast.info(t('uploadingBlocked'), { id: BLOCKED_TOAST_ID })
            return
        }
        if (!targets.some(({ getIsDirty }) => getIsDirty())) return

        isSavingRef.current = true
        setIsSaving(true)
        try {
            const nextFailures = await saveChangedForms(targets)
            const targetIds = targets.map(({ id }) => id)

            setFailures((current) => [...current.filter(({ id }) => !targetIds.includes(id)), ...nextFailures])
            if (nextFailures.length === 0) setSavedAt(new Date())
        } finally {
            isSavingRef.current = false
            setIsSaving(false)
        }
    }

    const reset = () => {
        for (const form of formsRef.current.values()) form.reset()
        setFailures([])
        setIsInputRefused(false)
    }

    const setPendingAction = (action: (() => void) | null) => setPendingActionState(() => action)

    const requestLeave = (action: () => void) => {
        if (![...formsRef.current.values()].some(({ isBlocked, getIsDirty }) => isBlocked || getIsDirty())) {
            action()
            return
        }

        setPendingAction(() => {
            reset()
            action()
        })
    }

    return {
        status: getSaveStatus({ forms, failures: openFailures, isSaving, isInputRefused, savedAt }),
        savedAt,
        failedLabels: openFailures.map(({ label }) => label),
        hasForms: forms.length > 0,
        hasUnsavedInput: forms.some(({ isDirty, isBlocked }) => isDirty || isBlocked),
        isBlocked: forms.some((form) => form.isBlocked),
        pendingAction,
        register,
        unregister,
        save,
        reset,
        requestLeave,
        setPendingAction,
    }
}

export const FormScopeContext = createContext<SaveScope | null>(null)

export const useFormScope = () => {
    const scope = use(FormScopeContext)
    if (scope === null) throw new Error('useFormScope must be used under FormScope')

    return scope
}
