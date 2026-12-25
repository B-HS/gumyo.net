'use client'

import { useTranslations } from 'next-intl'
import type { FC, PropsWithChildren } from 'react'
import { FormScopeContext, type SaveScope } from '@features/trip/form/use-save-scope'
import { useKeyboardShortcut } from '@shared/hooks/use-keyboard-shortcut'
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
    const tActions = useTranslations('common.actions')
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
                        dirty: t('dirty'),
                        saving: t('saving'),
                        saved: t('saved'),
                        failed: failedLabels.length > 0 ? t('failedNamed', { names: failedLabels.join(NAME_SEPARATOR) }) : t('failed'),
                        conflict: t('conflict'),
                        invalid: t('invalid'),
                        reset: t('reset'),
                        save: tActions('save'),
                        resetTitle: t('resetTitle'),
                        resetDescription: t('resetDescription'),
                        resetConfirm: t('resetConfirm'),
                        resetCancel: tActions('cancel'),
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
                labels={{
                    title: t('leaveTitle'),
                    description: t('leaveDescription'),
                    confirm: t('leaveConfirm'),
                    cancel: t('leaveCancel'),
                }}
                pendingAction={pendingAction}
                onPendingActionChange={setPendingAction}
            />
        </FormScopeContext>
    )
}
