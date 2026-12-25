'use client'

import { useEffect, useRef, useState } from 'react'
import { useCreateMailboxDraft, useDeleteMailboxDraft, useUpdateMailboxDraft } from '@entities/mailbox/mailbox-draft.query'
import type { EmailAddress } from '@entities/mailbox/mailbox.schema'
import type { CreateMailboxDraftParams, UpdateMailboxDraftParams } from '@entities/mailbox/mailbox.type'
import { isApiError, isUnconfirmedStatus } from '@shared/api/api-error'
import { EMAIL_ADDRESS_PATTERN } from '@shared/mail/lib/email'
import type { ComposeDraftValues, DraftStatus } from '@widgets/mail/compose-form/compose-form.client'

export const DRAFT_AUTOSAVE_DEBOUNCE_MS = 2000

const IMAGE_TAG_PATTERN = /<img\b/i

type DraftSession = {
    draftId: number | null
    draftAccountId: number | null
    values: ComposeDraftValues | null
    queuedSnapshot: string | null
    lastSave: Promise<boolean>
    isStopped: boolean
    hasUnconfirmedSave: boolean
}

const createSession = (draftId: number | null): DraftSession => ({
    draftId,
    draftAccountId: null,
    values: null,
    queuedSnapshot: null,
    lastSave: Promise.resolve(true),
    isStopped: false,
    hasUnconfirmedSave: false,
})

const stripHtml = (html: string) =>
    html
        .replace(/<[^>]*>/g, '')
        .replace(/&nbsp;|\xa0/g, ' ')
        .trim()

const hasMeaningfulContent = (values: ComposeDraftValues, signatureHtml: string) => {
    if (values.to.length > 0 || values.cc.length > 0 || values.bcc.length > 0) return true
    if (values.subject.trim().length > 0) return true
    if (values.bodyHtml === signatureHtml) return false
    return IMAGE_TAG_PATTERN.test(values.bodyHtml) || stripHtml(values.bodyHtml).length > 0
}

const validRecipients = (recipients: EmailAddress[]) => recipients.filter((recipient) => EMAIL_ADDRESS_PATTERN.test(recipient.address))

const buildCreatePayload = (values: ComposeDraftValues): CreateMailboxDraftParams => ({
    accountId: values.accountId,
    to: validRecipients(values.to),
    cc: validRecipients(values.cc),
    bcc: validRecipients(values.bcc),
    subject: values.subject,
    bodyHtml: values.bodyHtml,
})

const buildUpdatePayload = (values: ComposeDraftValues, draftAccountId: number | null): UpdateMailboxDraftParams => ({
    accountId: values.accountId === draftAccountId ? undefined : values.accountId,
    to: validRecipients(values.to),
    cc: validRecipients(values.cc),
    bcc: validRecipients(values.bcc),
    subject: values.subject,
    bodyHtml: values.bodyHtml,
})

const serializeValues = (values: ComposeDraftValues) =>
    JSON.stringify([values.accountId, values.to, values.cc, values.bcc, values.subject, values.bodyHtml])

type UseDraftAutosaveArgs = {
    open: boolean
    initialDraftId: number | null
    resolveSignatureHtml?: (accountId: number) => string
}

export const useDraftAutosave = ({ open, initialDraftId, resolveSignatureHtml }: UseDraftAutosaveArgs) => {
    const sessionRef = useRef<DraftSession>(createSession(initialDraftId))
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
    const chainRef = useRef<Promise<boolean>>(Promise.resolve(true))

    const createMutation = useCreateMailboxDraft()
    const updateMutation = useUpdateMailboxDraft()
    const deleteMutation = useDeleteMailboxDraft()
    const createRef = useRef(createMutation.mutateAsync)
    const updateRef = useRef(updateMutation.mutateAsync)
    const deleteRef = useRef(deleteMutation.mutateAsync)
    const resolveSignatureRef = useRef(resolveSignatureHtml)

    const [status, setStatus] = useState<DraftStatus>('idle')

    const [handlers] = useState(() => {
        const clearTimer = () => {
            if (timerRef.current) clearTimeout(timerRef.current)
            timerRef.current = null
        }

        const runSave = async (session: DraftSession, values: ComposeDraftValues) => {
            if (session.isStopped) return true
            if (session.draftId === null && !hasMeaningfulContent(values, resolveSignatureRef.current?.(values.accountId) ?? '')) return true
            const isCurrent = () => session === sessionRef.current && !session.isStopped
            if (isCurrent()) setStatus('saving')
            try {
                if (session.draftId === null) {
                    const draft = await createRef.current(buildCreatePayload(values))
                    session.draftId = draft.id
                } else {
                    await updateRef.current({ id: session.draftId, params: buildUpdatePayload(values, session.draftAccountId) })
                }
                session.draftAccountId = values.accountId
                if (isCurrent()) setStatus('saved')
                return true
            } catch (error) {
                session.queuedSnapshot = null
                if (!isApiError(error) || isUnconfirmedStatus(error.status)) session.hasUnconfirmedSave = true
                if (isCurrent()) setStatus('error')
                return false
            }
        }

        const enqueueSave = (session: DraftSession) => {
            const values = session.values
            if (!values || session.isStopped) return session.lastSave
            const snapshot = serializeValues(values)
            if (snapshot === session.queuedSnapshot) return session.lastSave
            session.queuedSnapshot = snapshot
            const previousSave = chainRef.current
            const save = (async () => {
                await previousSave
                return runSave(session, values)
            })()
            chainRef.current = save
            session.lastSave = save
            return save
        }

        const notifyChange = (values: ComposeDraftValues) => {
            const session = sessionRef.current
            const isBaseline = session.values === null
            session.values = values
            if (session.isStopped) return
            if (isBaseline) {
                session.queuedSnapshot = serializeValues(values)
                session.draftAccountId = values.accountId
                setStatus('idle')
                return
            }
            if (serializeValues(values) === session.queuedSnapshot) return
            clearTimer()
            timerRef.current = setTimeout(() => enqueueSave(session), DRAFT_AUTOSAVE_DEBOUNCE_MS)
        }

        const flush = () => {
            clearTimer()
            return enqueueSave(sessionRef.current)
        }

        const bindDeleteAfterSend = () => {
            const session = sessionRef.current
            return async () => {
                session.isStopped = true
                if (session === sessionRef.current) clearTimer()
                await chainRef.current
                const draftId = session.draftId
                if (draftId === null) return
                session.draftId = null
                await deleteRef.current(draftId)
            }
        }

        const bindHasDraft = () => {
            const session = sessionRef.current
            return () => session.draftId !== null || session.hasUnconfirmedSave
        }

        const startNextSession = () => {
            clearTimer()
            sessionRef.current = createSession(null)
        }

        return { notifyChange, flush, bindDeleteAfterSend, bindHasDraft, startNextSession }
    })

    useEffect(() => {
        createRef.current = createMutation.mutateAsync
        updateRef.current = updateMutation.mutateAsync
        deleteRef.current = deleteMutation.mutateAsync
        resolveSignatureRef.current = resolveSignatureHtml
    })

    useEffect(() => {
        if (open) {
            sessionRef.current.draftId = initialDraftId
            return
        }
        handlers.startNextSession()
    }, [open, initialDraftId, handlers])

    useEffect(
        () => () => {
            void handlers.flush()
        },
        [handlers],
    )

    const { notifyChange, flush, bindDeleteAfterSend, bindHasDraft } = handlers
    return { status, notifyChange, flush, bindDeleteAfterSend, bindHasDraft }
}
