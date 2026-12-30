import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { toast } from 'sonner'
import { POST_REQUIRED_FIELD_LABEL } from '@entities/post/post-status.constant'
import { createPostAction, discardPostDraftAction, publishPostAction, savePostDraftAction, unpublishPostAction } from '@entities/post/post.action'
import { fetchPostEditorState } from '@entities/post/post.client'
import type { PostCreateRequest, PostMutationResult } from '@entities/post/post-admin.schema'
import { createEditorSnapshot } from '@features/blog/editor/create-editor-snapshot'
import { createInitialSchedule } from '@features/blog/editor/create-initial-schedule'
import {
    AUTOSAVE_DEBOUNCE_MS,
    AUTOSAVE_MAX_INTERVAL_MS,
    AUTOSAVE_RETRY_MS,
    BACKUP_DEBOUNCE_MS,
    EDITOR_TOAST,
    KST_LABEL,
    NEW_POST_REVISION,
} from '@features/blog/editor/editor.constant'
import type {
    ConflictIntent,
    EditorBackupOffer,
    EditorDraftProblem,
    EditorHandoff,
    EditorMode,
    EditorOperation,
    EditorProblem,
    EditorRequiredField,
    EditorSavedState,
    EditorSnapshot,
    EditorTab,
    SaveOutcome,
    ScheduleInput,
} from '@features/blog/editor/editor.type'
import { EDITOR_BACKUP_STORAGE } from '@features/blog/editor/editor-backup-storage'
import { EDITOR_DRAFT_SCHEMA } from '@features/blog/editor/editor-draft.schema'
import { EDITOR_FORM_SCHEMA, type EditorFormValues } from '@features/blog/editor/editor-form.schema'
import { EDITOR_HANDOFF_STORE } from '@features/blog/editor/editor-handoff-store'
import { hasEditorContent } from '@features/blog/editor/has-editor-content'
import { isSameEditorValues } from '@features/blog/editor/is-same-editor-values'
import type { EditorForm } from '@features/blog/editor/use-editor-form'
import { validateSchedule } from '@features/blog/editor/validate-schedule'
import { type ActionResult, runServerAction } from '@shared/api/action-result'
import { createEditPath } from '@shared/blog/constants/article-path'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { createKstIso, formatKstDateTime } from '@shared/lib/date'

type Timer = ReturnType<typeof setTimeout>

type TimerRef = { current: Timer | null }

type ActionError = Extract<ActionResult<unknown>, { success: false }>['error']

type PublishAttempt = { values: EditorFormValues; isCreate: boolean; isFirstPublish: boolean }

type UseEditorControllerProps = {
    form: EditorForm
    mode: EditorMode
    initialSnapshot: EditorSnapshot
    handoff: EditorHandoff | null
}

const DRAFT_LIMITED_FIELDS = ['title', 'description', 'categoryId', 'tagIds'] as const
const MAX_TIMEOUT_MS = 2_147_483_647
const WRITE_TAB_FIELDS: ReadonlySet<string> = new Set(['title', 'description'])

const isUnconfirmed = ({ status }: ActionError) => status === HTTP_STATUS.NETWORK_FAILURE || status >= HTTP_STATUS.INTERNAL_SERVER_ERROR

const isDraftProblem = (problem: EditorProblem | null) => problem?.kind === 'invalid' || problem?.kind === 'incomplete'

const isPinnedProblem = (problem: EditorProblem | null) =>
    problem?.kind === 'conflict' || problem?.kind === 'unconfirmed' || (problem?.kind === 'error' && problem.intent === 'reload')

const isRequiredField = (field: PropertyKey): field is EditorRequiredField => Object.hasOwn(POST_REQUIRED_FIELD_LABEL, field)

const clearTimer = (timerRef: TimerRef) => {
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = null
}

const resolvePublishedAt = (status: EditorSavedState['status'], schedule: ScheduleInput) => {
    if (status === 'published') return undefined
    if (schedule.mode === 'schedule') return createKstIso(schedule.date, schedule.time)

    return status === 'scheduled' ? null : undefined
}

const loadLatestSnapshot = async (postId: number) => {
    try {
        return createEditorSnapshot(await fetchPostEditorState(postId))
    } catch {
        return null
    }
}

/**
 * Owns everything the editor persists: autosave (2s debounce, 15s ceiling, immediately when the tab hides),
 * the single-flight save queue, publish · schedule · unpublish · discard, 409 conflicts, the local backup and the
 * `/write` → `/edit/{id}` address change.
 * A new post keeps one `createKey` until the server confirms it. A key that was sent before may return the post of that first request,
 * so its content counts as unknown and the current input is saved once more. That save is based on `NEW_POST_REVISION`, not on the
 * returned revision, so the server answers 409 when the post was changed elsewhere in the meantime.
 * A conflict travels with the handoff, because the editor that takes over loads the latest revision and would overwrite silently.
 */
export const useEditorController = ({ form, mode, initialSnapshot, handoff }: UseEditorControllerProps) => {
    const initialSchedule = handoff?.schedule ?? createInitialSchedule(initialSnapshot.saved)

    const initialSaved = handoff?.conflict ? { ...initialSnapshot.saved, revision: handoff.conflict.revision } : initialSnapshot.saved
    const initialProblem: EditorProblem | null = handoff?.conflict ? { kind: 'conflict', intent: handoff.conflict.intent } : null

    const savedRef = useRef(initialSaved)
    const lastSavedValuesRef = useRef<EditorFormValues | null>(initialSnapshot.values)
    const createKeyRef = useRef<string | null>(null)
    const isCreateUnconfirmedRef = useRef(false)
    const isMountedRef = useRef(false)
    const saveRunRef = useRef<Promise<SaveOutcome> | null>(null)
    const hasPendingSaveRef = useRef(false)
    const operationRef = useRef<EditorOperation | null>(null)
    const isBlockedRef = useRef(initialProblem !== null)
    const conflictIntentRef = useRef<ConflictIntent | null>(handoff?.conflict?.intent ?? null)
    const hasInvalidDraftRef = useRef(false)
    const debounceTimerRef = useRef<Timer | null>(null)
    const maxIntervalTimerRef = useRef<Timer | null>(null)
    const retryTimerRef = useRef<Timer | null>(null)
    const backupTimerRef = useRef<Timer | null>(null)
    const lastSavedAtRef = useRef<string | null>(handoff?.lastSavedAt ?? null)
    const activeTabRef = useRef<EditorTab>(handoff?.activeTab ?? 'write')
    const scheduleRef = useRef<ScheduleInput>(initialSchedule)
    const backupOfferBaseValuesRef = useRef<EditorFormValues | null>(null)
    const isBackupKeptRef = useRef(false)
    const isBackupOfferedRef = useRef(false)

    const [saved, setSaved] = useState(initialSaved)
    const [operation, setOperation] = useState<EditorOperation | null>(null)
    const [isSaving, setIsSaving] = useState(false)
    const [isDirty, setIsDirty] = useState(() => (handoff ? !isSameEditorValues(handoff.values, initialSnapshot.values) : false))
    const [lastSavedAt, setLastSavedAt] = useState(handoff?.lastSavedAt ?? null)
    const [problem, setProblem] = useState<EditorProblem | null>(initialProblem)
    const [isDraftStale, setIsDraftStale] = useState(initialSnapshot.isDraftStale)
    const [backupOffer, setBackupOffer] = useState<EditorBackupOffer | null>(null)
    const [activeTab, setActiveTabState] = useState<EditorTab>(handoff?.activeTab ?? 'write')
    const [schedule, setScheduleState] = useState(initialSchedule)
    const [scheduleError, setScheduleError] = useState<string | null>(null)

    const isSavedValues = (values: EditorFormValues) => lastSavedValuesRef.current !== null && isSameEditorValues(values, lastSavedValuesRef.current)

    const getCreateKey = () => {
        createKeyRef.current ??= crypto.randomUUID()
        return createKeyRef.current
    }

    const writeHandoff = () => {
        const { postId, revision } = savedRef.current
        if (mode !== 'create' || postId === null) return

        EDITOR_HANDOFF_STORE.write({
            postId,
            values: form.getValues(),
            activeTab: activeTabRef.current,
            schedule: scheduleRef.current,
            lastSavedAt: lastSavedAtRef.current,
            conflict: isBlockedRef.current && conflictIntentRef.current ? { intent: conflictIntentRef.current, revision } : null,
            writtenAt: Date.now(),
        })
    }

    const setActiveTab = (tab: EditorTab) => {
        activeTabRef.current = tab
        setActiveTabState(tab)
        writeHandoff()
    }

    const setSchedule = (nextSchedule: ScheduleInput) => {
        scheduleRef.current = nextSchedule
        setScheduleState(nextSchedule)
        setScheduleError(null)
        writeHandoff()
    }

    const updateSaved = (patch: Partial<EditorSavedState>) => {
        savedRef.current = { ...savedRef.current, ...patch }
        setSaved(savedRef.current)
    }

    const settleElapsedSchedule = () => {
        const { status, publishedAt } = savedRef.current
        if (status !== 'scheduled' || publishedAt === null || Date.parse(publishedAt) > Date.now()) return

        updateSaved({ status: 'published' })
        scheduleRef.current = createInitialSchedule(savedRef.current)
        setScheduleState(scheduleRef.current)
    }

    const clearAutosaveTimers = () => {
        clearTimer(debounceTimerRef)
        clearTimer(maxIntervalTimerRef)
        clearTimer(retryTimerRef)
    }

    const writeBackupNow = () => {
        clearTimer(backupTimerRef)
        const { postId } = savedRef.current
        EDITOR_BACKUP_STORAGE.write(postId, {
            values: form.getValues(),
            savedAt: new Date().toISOString(),
            ...(postId === null && { createKey: getCreateKey() }),
        })
    }

    const markSaved = (values: EditorFormValues, savedAt: string) => {
        lastSavedValuesRef.current = values
        lastSavedAtRef.current = savedAt
        setLastSavedAt(savedAt)

        const isStillDirty = !isSameEditorValues(form.getValues(), values)
        setIsDirty(isStillDirty)
        if (isStillDirty) {
            writeBackupNow()
            return
        }

        clearTimer(backupTimerRef)
        EDITOR_BACKUP_STORAGE.remove(savedRef.current.postId)
    }

    const resetValues = (values: EditorFormValues) => {
        clearAutosaveTimers()
        clearTimer(backupTimerRef)
        lastSavedValuesRef.current = values
        form.reset(values, { keepFieldsRef: true })
        setIsDirty(false)
    }

    const applySnapshot = (snapshot: EditorSnapshot) => {
        savedRef.current = snapshot.saved
        setSaved(snapshot.saved)
        setIsDraftStale(snapshot.isDraftStale)
        scheduleRef.current = createInitialSchedule(snapshot.saved)
        setScheduleState(scheduleRef.current)
        resetValues(snapshot.values)
    }

    const isStrictDraft = () => savedRef.current.status === 'scheduled'

    const reportDraftErrors = (values: EditorFormValues, isStrict: boolean): EditorDraftProblem | null => {
        const parsed = (isStrict ? EDITOR_FORM_SCHEMA : EDITOR_DRAFT_SCHEMA).safeParse(values)

        if (parsed.success) {
            if (!hasInvalidDraftRef.current) return null
            hasInvalidDraftRef.current = false
            form.clearErrors([...DRAFT_LIMITED_FIELDS])
            setProblem((current) => (isDraftProblem(current) ? null : current))
            return null
        }

        hasInvalidDraftRef.current = true
        form.clearErrors([...DRAFT_LIMITED_FIELDS])
        parsed.error.issues.forEach((issue) => {
            const field = DRAFT_LIMITED_FIELDS.find((name) => name === issue.path[0])
            if (field) form.setError(field, { message: issue.message })
        })
        if (!EDITOR_DRAFT_SCHEMA.safeParse(values).success) return { kind: 'invalid' }

        return { kind: 'incomplete', fields: [...new Set(parsed.error.issues.flatMap((issue) => issue.path.slice(0, 1).filter(isRequiredField)))] }
    }

    const clearSaveProblem = () =>
        setProblem((current) => (isDraftProblem(current) || (current?.kind === 'error' && current.intent === 'save') ? null : current))

    const blockForConflict = (intent: ConflictIntent) => {
        isBlockedRef.current = true
        conflictIntentRef.current = intent
        clearAutosaveTimers()
        writeBackupNow()
        writeHandoff()
        setProblem({ kind: 'conflict', intent })
    }

    const holdUnconfirmedCreate = () => {
        isBlockedRef.current = true
        clearAutosaveTimers()
        writeBackupNow()
        setProblem({ kind: 'unconfirmed' })
    }

    const failSave = ({ code, status }: ActionError): SaveOutcome => {
        if (status === HTTP_STATUS.CONFLICT && savedRef.current.postId !== null) {
            blockForConflict('save')
            return { status: 'conflict' }
        }

        setProblem((current) => {
            if (current?.kind !== 'error' || !current.isExplicit) return { kind: 'error', intent: 'save', code, isExplicit: false }

            return current.intent === 'save' ? { ...current, code } : current
        })
        return { status: 'failed', code }
    }

    const sendCreate = async (input: PostCreateRequest) => {
        const isResend = isCreateUnconfirmedRef.current
        writeBackupNow()
        const createKey = getCreateKey()
        const result = await runServerAction(() => createPostAction({ ...input, createKey }))
        if (!result.success && isUnconfirmed(result.error)) isCreateUnconfirmedRef.current = true

        return { result, isResend }
    }

    const adoptCreatedPost = (post: PostMutationResult, isPublicHidden: boolean) => {
        const createdAt = new Date().toISOString()
        createKeyRef.current = null
        isCreateUnconfirmedRef.current = false
        updateSaved({ ...post, createdAt, updatedAt: createdAt, isPublicHidden })
        lastSavedValuesRef.current = null
        setIsDirty(true)
        writeBackupNow()
        EDITOR_BACKUP_STORAGE.remove(null)
        if (isMountedRef.current) window.history.replaceState(null, '', createEditPath(post.postId))
        writeHandoff()
    }

    const saveOnce = async (values: EditorFormValues, isForced: boolean): Promise<SaveOutcome> => {
        const draftProblem = reportDraftErrors(values, isStrictDraft())
        if (draftProblem) {
            setProblem(draftProblem)
            return { status: 'invalid', problem: draftProblem }
        }

        const { postId, revision } = savedRef.current

        if (postId === null) {
            const { result, isResend } = await sendCreate(values)
            if (!result.success && isUnconfirmed(result.error)) {
                holdUnconfirmedCreate()
                return { status: 'unconfirmed' }
            }
            if (!result.success) return failSave(result.error)

            adoptCreatedPost(isResend ? { ...result.data, revision: NEW_POST_REVISION } : result.data, values.isHide)
            if (isResend) return saveOnce(values, false)

            markSaved(values, new Date().toISOString())
            writeHandoff()
            clearSaveProblem()
            return { status: 'saved' }
        }

        const result = await runServerAction(() =>
            savePostDraftAction(postId, { ...values, revision: revision ?? NEW_POST_REVISION, force: isForced }),
        )
        if (!result.success) return failSave(result.error)

        const { target, savedAt } = result.data
        updateSaved(
            target === 'draft'
                ? { revision: result.data.revision, status: 'published', hasDraft: true, draftSavedAt: savedAt }
                : { revision: result.data.revision, updatedAt: savedAt, isPublicHidden: values.isHide },
        )
        markSaved(values, savedAt)
        writeHandoff()
        clearSaveProblem()
        return { status: 'saved' }
    }

    const shouldSave = (values: EditorFormValues, isForced: boolean) => {
        if (savedRef.current.postId === null) return hasEditorContent(values)

        return isForced || !isSavedValues(values)
    }

    const runSaveLoop = async (isForced: boolean): Promise<SaveOutcome> => {
        hasPendingSaveRef.current = false
        const values = form.getValues()
        if (!shouldSave(values, isForced)) return { status: 'skipped' }

        const outcome = await saveOnce(values, isForced)
        if (outcome.status === 'saved' && hasPendingSaveRef.current) return runSaveLoop(false)

        return outcome
    }

    const requestSave = (isForced = false) => {
        if (saveRunRef.current) {
            hasPendingSaveRef.current = true
            return saveRunRef.current
        }

        clearAutosaveTimers()
        setIsSaving(true)
        const run = (async () => {
            try {
                return await runSaveLoop(isForced)
            } finally {
                saveRunRef.current = null
                setIsSaving(false)
            }
        })()
        saveRunRef.current = run

        return run
    }

    const scheduleRetry = () => {
        clearTimer(retryTimerRef)
        if (!isMountedRef.current) return

        retryTimerRef.current = setTimeout(() => void flushAutosave(), AUTOSAVE_RETRY_MS)
    }

    const flushAutosave = async () => {
        clearAutosaveTimers()
        if (isBlockedRef.current || operationRef.current) return

        const outcome = await requestSave()
        if (outcome.status === 'failed') scheduleRetry()
    }

    const scheduleAutosave = () => {
        if (!isMountedRef.current || isBlockedRef.current || operationRef.current) return
        if (savedRef.current.postId === null && !hasEditorContent(form.getValues())) return

        clearTimer(debounceTimerRef)
        debounceTimerRef.current = setTimeout(() => void flushAutosave(), AUTOSAVE_DEBOUNCE_MS)
        if (!maxIntervalTimerRef.current) maxIntervalTimerRef.current = setTimeout(() => void flushAutosave(), AUTOSAVE_MAX_INTERVAL_MS)
    }

    const handleValuesChange = () => {
        const values = form.getValues()
        if (backupOfferBaseValuesRef.current && !isSameEditorValues(values, backupOfferBaseValuesRef.current)) {
            backupOfferBaseValuesRef.current = null
            setBackupOffer((current) => current && { ...current, isInputStarted: true })
        }
        const isChanged = !isSavedValues(values)
        setIsDirty(isChanged)
        writeHandoff()
        if (hasInvalidDraftRef.current) {
            const draftProblem = reportDraftErrors(values, isStrictDraft())
            if (draftProblem) setProblem((current) => (isDraftProblem(current) ? draftProblem : current))
        }

        if (!isChanged) {
            clearTimer(debounceTimerRef)
            clearTimer(maxIntervalTimerRef)
            clearTimer(backupTimerRef)
            if (!isBackupKeptRef.current) EDITOR_BACKUP_STORAGE.remove(savedRef.current.postId)
            return
        }

        isBackupKeptRef.current = isBackupOfferedRef.current
        clearTimer(backupTimerRef)
        backupTimerRef.current = setTimeout(writeBackupNow, BACKUP_DEBOUNCE_MS)
        scheduleAutosave()
    }

    const runExclusive = async (nextOperation: EditorOperation, task: () => Promise<boolean>) => {
        if (operationRef.current) return false

        operationRef.current = nextOperation
        setOperation(nextOperation)
        clearAutosaveTimers()

        try {
            await saveRunRef.current
            return await task()
        } finally {
            operationRef.current = null
            setOperation(null)
            if (!isSavedValues(form.getValues())) scheduleAutosave()
        }
    }

    const focusTabWithError = (fieldNames: readonly string[]) =>
        setActiveTab(fieldNames.some((name) => WRITE_TAB_FIELDS.has(name)) ? 'write' : 'settings')

    const requestSaveNow = async () => {
        const isCreate = savedRef.current.postId === null
        if (isCreate && !hasEditorContent(form.getValues())) {
            toast.error(EDITOR_TOAST.EMPTY_DRAFT)
            return
        }
        if (isBlockedRef.current) return

        await runExclusive('save', async () => {
            const outcome = await requestSave()

            if (outcome.status === 'saved') toast.success(isCreate ? EDITOR_TOAST.CREATED : EDITOR_TOAST.UPDATED)
            if (outcome.status === 'skipped') toast(EDITOR_TOAST.NOTHING_TO_SAVE)
            if (outcome.status === 'unconfirmed') toast.error(EDITOR_TOAST.CREATE_UNCONFIRMED)
            if (outcome.status === 'invalid' && outcome.problem.kind === 'invalid') toast.error(EDITOR_TOAST.INVALID_DRAFT)
            if (outcome.status === 'invalid' && outcome.problem.kind === 'incomplete') {
                const description = outcome.problem.fields.map((field) => POST_REQUIRED_FIELD_LABEL[field]).join(', ')
                toast.error(EDITOR_TOAST.INCOMPLETE_SCHEDULED, { description })
            }
            if (outcome.status === 'invalid') focusTabWithError(Object.keys(form.formState.errors))
            if (outcome.status === 'failed') {
                setProblem({ kind: 'error', intent: 'save', code: outcome.code, isExplicit: true })
                toast.error(savedRef.current.postId === null ? EDITOR_TOAST.CREATE_FAILED : EDITOR_TOAST.UPDATE_FAILED)
            }

            return outcome.status === 'saved' || outcome.status === 'skipped'
        })
    }

    const failOperation = (intent: Exclude<ConflictIntent, 'save'>, { code, status }: ActionError, message: string) => {
        if (status === HTTP_STATUS.CONFLICT && savedRef.current.postId !== null) {
            blockForConflict(intent)
            return false
        }

        isBlockedRef.current = false
        setProblem({ kind: 'error', intent, code, isExplicit: true })
        toast.error(message)
        return false
    }

    const applyPublishResult = (result: ActionResult<PostMutationResult>, { values, isCreate, isFirstPublish }: PublishAttempt) => {
        if (!result.success) {
            if (isCreate && isUnconfirmed(result.error)) {
                holdUnconfirmedCreate()
                toast.error(EDITOR_TOAST.CREATE_UNCONFIRMED)
                return false
            }

            return failOperation('publish', result.error, isCreate ? EDITOR_TOAST.CREATE_FAILED : EDITOR_TOAST.UPDATE_FAILED)
        }

        const { status, publishedAt } = result.data
        const savedAt = new Date().toISOString()
        if (isCreate) adoptCreatedPost(result.data, values.isHide)
        updateSaved({ ...result.data, hasDraft: false, draftSavedAt: null, isPublicHidden: values.isHide, updatedAt: savedAt })
        markSaved(values, savedAt)
        isBlockedRef.current = false
        setProblem(null)
        setIsDraftStale(false)
        scheduleRef.current = createInitialSchedule({ status, publishedAt })
        setScheduleState(scheduleRef.current)
        writeHandoff()

        if (status === 'scheduled' && publishedAt) {
            toast.success(EDITOR_TOAST.SCHEDULED, { description: `${formatKstDateTime(publishedAt)} ${KST_LABEL}` })
            return true
        }

        toast.success(isFirstPublish ? EDITOR_TOAST.PUBLISHED : EDITOR_TOAST.UPDATED)
        return true
    }

    const publish = async (isForced: boolean) => {
        settleElapsedSchedule()
        const currentSchedule = scheduleRef.current
        const isScheduling = savedRef.current.status !== 'published' && currentSchedule.mode === 'schedule'
        const nextScheduleError = isScheduling ? validateSchedule(currentSchedule, Date.now()) : null

        setScheduleError(nextScheduleError)
        if (nextScheduleError) {
            setActiveTab('settings')
            return false
        }

        return runExclusive('publish', async () => {
            writeHandoff()
            const values = form.getValues()
            const isFirstPublish = savedRef.current.status !== 'published'

            if (savedRef.current.postId === null) {
                const publishedAt = resolvePublishedAt(savedRef.current.status, currentSchedule)
                const { result, isResend } = await sendCreate({ ...values, isPublished: true, publishedAt })
                if (!result.success || !isResend) return applyPublishResult(result, { values, isCreate: true, isFirstPublish })

                adoptCreatedPost({ ...result.data, revision: NEW_POST_REVISION }, values.isHide)
            }

            const { postId, status, revision } = savedRef.current
            if (postId === null) return false

            const publishedAt = resolvePublishedAt(status, currentSchedule)
            const result = await runServerAction(() =>
                publishPostAction(postId, { content: values, publishedAt, revision: revision ?? NEW_POST_REVISION, force: isForced }),
            )
            return applyPublishResult(result, { values, isCreate: false, isFirstPublish })
        })
    }

    const requestPublish = () =>
        void form.handleSubmit(
            () => publish(false),
            (errors) => focusTabWithError(Object.keys(errors)),
        )()

    const unpublish = async (isForced: boolean) =>
        runExclusive('unpublish', async () => {
            settleElapsedSchedule()
            const values = form.getValues()
            const { postId, revision, status, publishedAt } = savedRef.current
            if (postId === null) return false
            if (reportDraftErrors(values, false)) {
                toast.error(EDITOR_TOAST.INVALID_DRAFT)
                focusTabWithError(Object.keys(form.formState.errors))
                return false
            }

            writeHandoff()
            const result = await runServerAction(() =>
                unpublishPostAction(postId, { content: values, revision: revision ?? NEW_POST_REVISION, force: isForced }),
            )

            if (!result.success) return failOperation('unpublish', result.error, EDITOR_TOAST.UPDATE_FAILED)

            const savedAt = new Date().toISOString()
            const wasScheduled = status === 'scheduled'
            updateSaved({
                status: 'draft',
                publishedAt: wasScheduled ? null : publishedAt,
                revision: result.data.revision,
                hasDraft: false,
                draftSavedAt: null,
                isPublicHidden: values.isHide,
                updatedAt: savedAt,
            })
            markSaved(values, savedAt)
            isBlockedRef.current = false
            setProblem(null)
            setIsDraftStale(false)
            scheduleRef.current = { ...scheduleRef.current, mode: 'now' }
            setScheduleState(scheduleRef.current)
            writeHandoff()
            toast.success(wasScheduled ? EDITOR_TOAST.SCHEDULE_CANCELED : EDITOR_TOAST.UNPUBLISHED)
            return true
        })

    const requestDiscardDraft = async () =>
        runExclusive('discard', async () => {
            const { postId } = savedRef.current
            if (postId === null) return false

            const result = await runServerAction(() => discardPostDraftAction(postId))
            if (!result.success) {
                setProblem({ kind: 'error', intent: 'discard', code: result.error.code, isExplicit: true })
                toast.error(EDITOR_TOAST.DISCARD_FAILED)
                return false
            }

            const latest = await loadLatestSnapshot(postId)
            if (!latest) {
                updateSaved({ revision: result.data.revision, hasDraft: false, draftSavedAt: null })
                setIsDraftStale(false)
                isBlockedRef.current = true
                clearAutosaveTimers()
                writeBackupNow()
                setProblem({ kind: 'error', intent: 'reload', code: 'NETWORK', isExplicit: true })
                toast.error(EDITOR_TOAST.RELOAD_FAILED)
                return true
            }

            applySnapshot(latest)
            EDITOR_BACKUP_STORAGE.remove(postId)
            isBlockedRef.current = false
            setProblem(null)
            toast.success(EDITOR_TOAST.DRAFT_DISCARDED)
            return true
        })

    const reloadLatest = async () =>
        runExclusive('reload', async () => {
            const { postId } = savedRef.current
            if (postId === null) return false

            writeBackupNow()
            const latest = await loadLatestSnapshot(postId)
            if (!latest) {
                setProblem((current) => current ?? { kind: 'error', intent: 'reload', code: 'NETWORK', isExplicit: true })
                toast.error(EDITOR_TOAST.RELOAD_FAILED)
                return false
            }

            isBackupKeptRef.current = true
            applySnapshot(latest)
            isBlockedRef.current = false
            setProblem(null)
            toast.success(EDITOR_TOAST.RELOADED)
            return true
        })

    const forceSave = async () => {
        const outcome = await requestSave(true)
        if (outcome.status === 'failed') scheduleRetry()
    }

    const overwriteConflict = () => {
        if (problem?.kind !== 'conflict') return

        isBlockedRef.current = false
        setProblem(null)
        if (problem.intent === 'publish') {
            void publish(true)
            return
        }
        if (problem.intent === 'unpublish') {
            void unpublish(true)
            return
        }

        void forceSave()
    }

    const retryProblem = () => {
        if (problem?.kind !== 'error') return

        const retryByIntent = {
            save: requestSaveNow,
            publish: requestPublish,
            unpublish: () => unpublish(false),
            discard: requestDiscardDraft,
            reload: reloadLatest,
        } as const satisfies Record<EditorOperation, () => unknown>

        setProblem(null)
        void retryByIntent[problem.intent]()
    }

    const dismissProblem = () => setProblem((current) => (isPinnedProblem(current) ? current : null))

    const retryUnconfirmedCreate = () => {
        if (problem?.kind !== 'unconfirmed') return

        isBlockedRef.current = false
        setProblem(null)
        void requestSaveNow()
    }

    const offerBackup = () => {
        const { saved: initialSaved, serverSavedAt } = initialSnapshot
        const backup = EDITOR_BACKUP_STORAGE.read(initialSaved.postId)
        if (!backup || isSameEditorValues(backup.values, form.getValues())) return
        if (serverSavedAt && Date.parse(backup.savedAt) <= Date.parse(serverSavedAt)) return
        if (initialSaved.postId === null && !hasEditorContent(backup.values)) return

        backupOfferBaseValuesRef.current = form.getValues()
        isBackupOfferedRef.current = true
        isBackupKeptRef.current = true
        setBackupOffer({ ...backup, postId: initialSaved.postId, isInputStarted: false })
    }

    const restoreBackup = () => {
        if (!backupOffer || backupOffer.isInputStarted) return

        backupOfferBaseValuesRef.current = null
        isBackupOfferedRef.current = false
        isBackupKeptRef.current = false
        if (savedRef.current.postId === null && backupOffer.createKey) {
            createKeyRef.current = backupOffer.createKey
            isCreateUnconfirmedRef.current = true
        }
        form.reset(backupOffer.values, { keepDefaultValues: true, keepFieldsRef: true })
        setBackupOffer(null)
        handleValuesChange()
        toast.success(EDITOR_TOAST.RESTORED)
    }

    const copyBackup = async () => {
        if (!backupOffer) return

        try {
            await navigator.clipboard.writeText(`${backupOffer.values.title}\n\n${backupOffer.values.description}`)
            toast.success(EDITOR_TOAST.BACKUP_COPIED)
        } catch {
            toast.error(EDITOR_TOAST.BACKUP_COPY_FAILED)
        }
    }

    const dismissBackup = () => {
        if (!backupOffer) return

        backupOfferBaseValuesRef.current = null
        isBackupOfferedRef.current = false
        isBackupKeptRef.current = false
        if (EDITOR_BACKUP_STORAGE.read(backupOffer.postId)?.savedAt === backupOffer.savedAt) EDITOR_BACKUP_STORAGE.remove(backupOffer.postId)
        setBackupOffer(null)
    }

    const markDeleted = () => {
        isBlockedRef.current = true
        clearAutosaveTimers()
        clearTimer(backupTimerRef)
        lastSavedValuesRef.current = form.getValues()
        setIsDirty(false)
        EDITOR_BACKUP_STORAGE.remove(savedRef.current.postId)
        EDITOR_HANDOFF_STORE.clear(savedRef.current.postId)
    }

    const handleFormChange = useEffectEvent(handleValuesChange)

    const handleMount = useEffectEvent(() => {
        isMountedRef.current = true
        if (mode === 'edit') EDITOR_HANDOFF_STORE.clear(initialSnapshot.saved.postId)
    })

    const resumeInput = useEffectEvent(() => {
        offerBackup()
        if (handoff) handleValuesChange()
    })

    const handleUnmount = useEffectEvent(() => {
        isMountedRef.current = false
        const hasUnsavedInput = backupTimerRef.current !== null || debounceTimerRef.current !== null || maxIntervalTimerRef.current !== null
        if (hasUnsavedInput) {
            writeHandoff()
            writeBackupNow()
        }
        clearAutosaveTimers()
    })

    const handleScheduleElapsed = useEffectEvent(settleElapsedSchedule)

    const handlePageHidden = useEffectEvent(() => void flushAutosave())

    useEffect(() => form.subscribe({ formState: { values: true }, callback: () => handleFormChange() }), [form])

    useEffect(() => {
        handleMount()
        const timer = setTimeout(() => resumeInput())

        return () => {
            clearTimeout(timer)
            handleUnmount()
        }
    }, [])

    useEffect(() => {
        if (saved.status !== 'scheduled' || saved.publishedAt === null) return

        const publishAt = Date.parse(saved.publishedAt)
        const timerRef: TimerRef = { current: null }
        const waitForPublishAt = () => {
            const remainingMs = publishAt - Date.now()
            if (remainingMs <= 0) {
                handleScheduleElapsed()
                return
            }
            timerRef.current = setTimeout(waitForPublishAt, Math.min(remainingMs, MAX_TIMEOUT_MS))
        }

        waitForPublishAt()
        return () => clearTimer(timerRef)
    }, [saved.status, saved.publishedAt])

    useEffect(() => {
        const handleVisibilityChange = () => {
            if (document.visibilityState === 'hidden') handlePageHidden()
        }

        document.addEventListener('visibilitychange', handleVisibilityChange)
        return () => document.removeEventListener('visibilitychange', handleVisibilityChange)
    }, [])

    return {
        saved,
        operation,
        isSaving,
        isDirty,
        lastSavedAt,
        problem,
        isDraftStale,
        backupOffer,
        activeTab,
        setActiveTab,
        schedule,
        setSchedule,
        scheduleError,
        writeHandoff,
        requestSaveNow: () => void requestSaveNow(),
        requestPublish,
        requestUnpublish: () => unpublish(false),
        requestDiscardDraft,
        reloadLatest: () => void reloadLatest(),
        overwriteConflict,
        retryProblem,
        dismissProblem,
        retryUnconfirmedCreate,
        keepStaleDraft: () => setIsDraftStale(false),
        restoreBackup,
        copyBackup: () => void copyBackup(),
        dismissBackup,
        markDeleted,
    }
}
