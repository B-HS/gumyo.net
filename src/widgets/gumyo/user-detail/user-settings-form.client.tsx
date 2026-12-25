'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from 'next/navigation'
import { type FC, type ReactNode, type SubmitEvent, useId, useRef, useState } from 'react'
import { type FieldErrors, useForm, useFormState, useWatch } from 'react-hook-form'
import { Field, FieldError, FieldLabel } from '@sharpening/core/components/field'
import { useSetUserRoles, useUpdateUserQuota } from '@entities/gumyo/user/user.query'
import type { User } from '@entities/gumyo/user/user.schema'
import { QuotaInput } from '@features/gumyo/quota-input/quota-input'
import { type QuotaValue, readQuota } from '@features/gumyo/quota-input/quota-value'
import { UserRoleChoices } from '@widgets/gumyo/user-detail/user-role-choices'
import {
    type AdminChange,
    findAdminChange,
    listChangedSettings,
    toShownSettings,
    userSettingsFormSchema,
    type UserSettingsFormValues,
} from '@widgets/gumyo/user-detail/user-settings-form.schema'
import { SAVE_BAR_LABELS, UNSAVED_CHANGES_LABELS } from '@shared/gumyo/constants/label'
import { formatKstTime } from '@shared/lib/date'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { SaveBar, type SaveStatus } from '@shared/ui/save-bar'
import { Section } from '@shared/ui/section'
import { UnsavedChangesGuard } from '@shared/ui/unsaved-changes-guard'

export type UserSettingsFormProps = {
    user: Pick<User, 'id' | 'email' | 'roles' | 'storageQuotaBytes' | 'storageUsedBytes'>
    /** Whether this is the user who is signed in. */
    isSelf: boolean
    canSetRoles: boolean
    canUpdateQuota: boolean
    /** `saveBar` belongs outside the scroll area, in the `bottom` of `PageFrame`. It is `null` when the viewer may change nothing. */
    children: (parts: { fields: ReactNode; saveBar: ReactNode }) => ReactNode
}

type ChangedSettings = ReturnType<typeof listChangedSettings>
type Confirmation = { change: AdminChange; changed: ChangedSettings }

const UNTOUCHED: UserSettingsFormValues = { roles: null, quota: null }

const ADMIN_CHANGE_TEXT = {
    'grant': { title: '관리자 권한을 줄까요?', description: '모든 관리 화면을 쓸 수 있게 됩니다.', confirm: '권한 주기' },
    'revoke': { title: '관리자 권한을 뺄까요?', description: '관리자만 할 수 있는 일을 더 할 수 없습니다.', confirm: '권한 빼기' },
    'revoke-self': { title: '내 관리자 권한을 뺄까요?', description: '저장하면 이 화면을 더 볼 수 없습니다.', confirm: '권한 빼기' },
} as const satisfies Record<AdminChange, { title: string; description: string; confirm: string }>

const isDone = async (request: Promise<unknown>) => {
    try {
        await request
        return true
    } catch {
        return false
    }
}

const isSameValue = (left: unknown, right: unknown) => JSON.stringify(left) === JSON.stringify(right)

/**
 * Roles and storage quota of a user. Only what changed is sent, and what fails stays in the form while the other one is saved.
 * It keeps its input as long as it is mounted, so draw it around the tabs of the screen. Give it the user ID as `key`.
 */
export const UserSettingsForm: FC<UserSettingsFormProps> = ({ user, isSelf, canSetRoles, canUpdateQuota, children }) => {
    const roleGroupRef = useRef<HTMLDivElement>(null)
    const quotaRef = useRef<HTMLInputElement>(null)

    const [isSaving, setIsSaving] = useState(false)
    const [hasFailed, setHasFailed] = useState(false)
    const [savedTime, setSavedTime] = useState<string>()
    const [confirmation, setConfirmation] = useState<Confirmation | null>(null)
    const [isConfirmOpen, setIsConfirmOpen] = useState(false)

    const router = useRouter()
    const id = useId()
    const { control, getValues, handleSubmit, reset, setValue, trigger } = useForm<UserSettingsFormValues>({
        resolver: zodResolver(userSettingsFormSchema),
        defaultValues: UNTOUCHED,
        shouldFocusError: false,
    })
    const [roles, quota] = useWatch({ control, name: ['roles', 'quota'] })
    const { errors } = useFormState({ control })
    const { mutateAsync: setUserRoles } = useSetUserRoles()
    const { mutateAsync: updateUserQuota } = useUpdateUserQuota()

    const formId = `${id}-form`
    const roleLabelId = `${id}-role`
    const roleErrorId = `${id}-role-error`
    const shown = toShownSettings({ roles, quota }, user)
    const changes = listChangedSettings({ roles, quota }, user)
    const isDirty = changes.roles !== null || changes.quota !== null
    const isInvalid = Boolean(errors.roles ?? errors.quota)

    const clearResult = () => {
        setHasFailed(false)
        setSavedTime(undefined)
    }

    const applyChange = (name: keyof UserSettingsFormValues) => {
        clearResult()
        if (errors[name]) void trigger(name)
    }

    const handleRolesChange = (nextRoles: string[]) => {
        setValue('roles', nextRoles)
        applyChange('roles')
    }

    const handleQuotaChange = (nextQuota: QuotaValue) => {
        setValue('quota', nextQuota)
        applyChange('quota')
    }

    const saveQuota = async (submitted: QuotaValue | null) => {
        const bytes = submitted && readQuota(submitted).bytes
        if (bytes === null) return true
        if (!(await isDone(updateUserQuota({ userId: user.id, storageQuotaBytes: bytes })))) return false

        if (isSameValue(getValues('quota'), submitted)) setValue('quota', null)
        return true
    }

    const saveRoles = async (submitted: string[] | null) => {
        if (submitted === null) return true
        if (!(await isDone(setUserRoles({ userId: user.id, role: submitted })))) return false

        if (isSameValue(getValues('roles'), submitted)) setValue('roles', null)
        return true
    }

    const save = async (changed: ChangedSettings, adminChange: AdminChange | null) => {
        const isLeaving = adminChange === 'revoke-self'
        setIsSaving(true)
        const isQuotaSaved = await saveQuota(changed.quota)
        const areRolesSaved = (isQuotaSaved || !isLeaving) && (await saveRoles(changed.roles))
        setIsSaving(false)

        const isSaved = isQuotaSaved && areRolesSaved
        setHasFailed(!isSaved)
        if (isSaved) setSavedTime(formatKstTime(new Date().toISOString()))
        if (areRolesSaved && isLeaving) router.refresh()
    }

    const handleValid = async (values: UserSettingsFormValues) => {
        const changed = listChangedSettings(values, user)
        const adminChange = findAdminChange(user.roles, changed.roles, isSelf)
        if (adminChange === null) {
            await save(changed, null)
            return
        }

        setConfirmation({ change: adminChange, changed })
        setIsConfirmOpen(true)
    }

    const handleInvalid = (invalid: FieldErrors<UserSettingsFormValues>) => {
        const field = invalid.roles ? roleGroupRef.current?.querySelector<HTMLElement>('[role=checkbox]') : quotaRef.current
        field?.focus()
    }

    const handleFormSubmit = (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault()
        if (!isSaving && isDirty) void handleSubmit(handleValid, handleInvalid)()
    }

    const handleReset = () => {
        reset(UNTOUCHED)
        clearResult()
    }

    const getStatus = (): SaveStatus => {
        if (isSaving) return 'saving'
        if (!isDirty) return savedTime ? 'saved' : 'clean'
        if (isInvalid) return 'invalid'

        return hasFailed ? 'failed' : 'dirty'
    }

    const confirmText = confirmation && ADMIN_CHANGE_TEXT[confirmation.change]

    const fields = (
        <Section title='권한과 한도'>
            <form id={formId} noValidate onSubmit={handleFormSubmit} className='@container'>
                <div className='grid gap-4 p-3.5 @2xl:grid-cols-2'>
                    <Field className='min-w-0'>
                        <FieldLabel id={roleLabelId} data-invalid={Boolean(errors.roles)} asChild>
                            <span>역할</span>
                        </FieldLabel>
                        <UserRoleChoices
                            ref={roleGroupRef}
                            savedRoles={user.roles}
                            value={shown.roles}
                            labelId={roleLabelId}
                            errorId={errors.roles && roleErrorId}
                            disabled={!canSetRoles}
                            onChange={handleRolesChange}
                        />
                        <FieldError id={roleErrorId} className='leading-4'>
                            {errors.roles?.message}
                        </FieldError>
                    </Field>
                    <QuotaInput
                        ref={quotaRef}
                        id={`${id}-quota`}
                        value={shown.quota}
                        usedBytes={user.storageUsedBytes}
                        error={errors.quota?.message}
                        disabled={!canUpdateQuota}
                        onChange={handleQuotaChange}
                    />
                </div>
            </form>
        </Section>
    )

    const saveBar =
        canSetRoles || canUpdateQuota ? (
            <SaveBar status={getStatus()} labels={SAVE_BAR_LABELS} savedTime={savedTime} formId={formId} onReset={handleReset} />
        ) : null

    return (
        <>
            {children({ fields, saveBar })}
            {confirmation && confirmText ? (
                <ConfirmDialog
                    open={isConfirmOpen}
                    title={confirmText.title}
                    description={`${user.email} · ${confirmText.description}`}
                    cancelLabel='취소'
                    confirmLabel={confirmText.confirm}
                    pendingLabel='저장 중'
                    isDestructive={confirmation.change !== 'grant'}
                    onConfirm={() => save(confirmation.changed, confirmation.change)}
                    onOpenChange={setIsConfirmOpen}
                />
            ) : null}
            <UnsavedChangesGuard isDirty={isDirty} labels={UNSAVED_CHANGES_LABELS} isHistoryGuarded />
        </>
    )
}
