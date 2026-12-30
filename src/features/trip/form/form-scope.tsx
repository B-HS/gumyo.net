'use client'

import { useLocale, useTranslations } from 'next-intl'
import type { FC, PropsWithChildren } from 'react'
import { FormScopeContext, type SaveScope } from '@features/trip/form/use-save-scope'
import { LEAVE_TEXT } from '@shared/constants/leave-text'
import { SAVE_BAR_TEXT } from '@shared/constants/save-bar-text'
import { useKeyboardShortcut } from '@shared/hooks/use-keyboard-shortcut'
import type { Locale } from '@shared/i18n/locale'
import { SaveBar } from '@shared/ui/save-bar'
import { UnsavedChangesGuard } from '@shared/ui/unsaved-changes-guard'

export type FormScopeProps = PropsWithChildren<{ scope: SaveScope }>

const SAVE_KEY = 's'
const CONFIRM_DIALOG_SELECTOR = '[role=alertdialog]'
const NAME_SEPARATOR = ', '
const SAVED_TIME_FORMAT = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' })

/**
 * Gives the forms inside one save bar, one Ctrl/Cmd+S and one question before unsaved input is lost.
 * The bar is drawn after the children, and only while a form is mounted.
 */
export const FormScope: FC<FormScopeProps> = ({ scope, children }) => {
    const t = useTranslations('saveBar')
    const locale = useLocale() as Locale
    const { status, savedAt, failedLabels, hasForms, hasUnsavedInput, isBlocked, pendingAction, save, reset, setPendingAction } = scope

    const handleShortcut = () => {
        if (!hasForms || document.querySelector(CONFIRM_DIALOG_SELECTOR) !== null) return

        void save()
    }

    useKeyboardShortcut([{ key: SAVE_KEY, hasModifier: true, isAllowedInEditable: true, onTrigger: handleShortcut }])

    return (
        <FormScopeContext value={scope}>
            {children}
            {hasForms ? (
                <SaveBar
                    status={status}
                    labels={{
                        ...SAVE_BAR_TEXT[locale],
                        ...(failedLabels.length > 0 && { failed: t('failedNamed', { names: failedLabels.join(NAME_SEPARATOR) }) }),
                    }}
                    savedTime={savedAt ? SAVED_TIME_FORMAT.format(savedAt) : undefined}
                    hasShortcut
                    isLocked={isBlocked}
                    onReset={reset}
                    onSave={() => void save()}
                />
            ) : null}
            <UnsavedChangesGuard
                isDirty={hasUnsavedInput}
                labels={LEAVE_TEXT[locale]}
                pendingAction={pendingAction}
                onPendingActionChange={setPendingAction}
            />
        </FormScopeContext>
    )
}
