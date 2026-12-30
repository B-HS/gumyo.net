'use client'

import { ClipboardCheck, ClipboardList, FileText, Send } from 'lucide-react'
import { useTranslations } from 'next-intl'
import Link from 'next/link'
import { type FC, type FormEvent, useRef, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { cn } from '@sharpening/core/lib/cn'
import { type AnswerProblem, findProblems, type FormAnswers, NO_ANSWERS, pickAnswers } from '@entities/memo/form/form'
import { formApi, refusedFieldsSchema } from '@entities/memo/form/form.api'
import type { OpenForm, Thanks } from '@entities/memo/form/form.schema'
import { Confetti } from '@features/memo/form/confetti'
import { FormBody } from '@features/memo/form/form-body'
import { createDraft, createDraftKey, readDraft } from '@features/memo/form/form-draft'
import { getErrorMessage, isApiError } from '@shared/api/api-error'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { removeStoredValue, useStoredValue, writeStoredValue } from '@shared/hooks/use-stored-value'
import { createLoginHref } from '@shared/lib/login-path'
import { LOGIN_PATH } from '@shared/memo/constants/site'
import { createPageHref } from '@shared/memo/lib/memo-route'
import { createFormHref } from '@shared/memo/lib/public-address'
import { BusyButton } from '@shared/ui/busy-button'
import { PageNotice } from '@shared/ui/page-notice'
import { PublicFrame } from '@widgets/memo/public-frame/public-frame.client'

type PublicFormProps = { form: OpenForm }

const VALUES_PATH = 'values.'
const ANSWER_SELECTOR = 'input, textarea, select, button'

const listRefused = (error: unknown) => {
    const refused = refusedFieldsSchema.safeParse(isApiError(error) ? error.details : undefined)
    return refused.success ? refused.data.fields.flatMap(({ path }) => (path.startsWith(VALUES_PATH) ? [path.slice(VALUES_PATH.length)] : [])) : []
}

/** For a form that nobody can answer now. */
export const ClosedForm: FC = () => {
    const t = useTranslations('memo.form')
    return (
        <PublicFrame>
            <PageNotice title={t('closedTitle')} description={t('closedDescription')} media={<ClipboardList />} />
        </PublicFrame>
    )
}

/** A form for somebody who may know nothing of the app. What they write stays on the device until it is sent. */
export const PublicForm: FC<PublicFormProps> = ({ form }) => {
    const formRef = useRef<HTMLFormElement>(null)

    const [thanks, setThanks] = useState<Thanks | null>(null)
    /** Problems only show once somebody has tried to send the answers. */
    const [isTried, setIsTried] = useState(false)
    const [refusedIds, setRefusedIds] = useState<readonly string[]>([])
    const [isSending, setIsSending] = useState(false)
    const [failure, setFailure] = useState<string | null>(null)

    const t = useTranslations('memo')
    const draftKey = createDraftKey(form.id)
    const draft = readDraft(useStoredValue(draftKey))

    const answers = draft ?? NO_ANSWERS
    const found = findProblems(form.questions, answers)
    const problems: ReadonlyMap<string, AnswerProblem> = isTried
        ? new Map([...refusedIds.map((id) => [id, 'missing'] as const), ...found])
        : new Map()

    const focusQuestion = (propertyId: string | undefined) =>
        [...(formRef.current?.querySelectorAll<HTMLElement>('[data-question]') ?? [])]
            .find(({ dataset }) => dataset.question === propertyId)
            ?.querySelector<HTMLElement>(ANSWER_SELECTOR)
            ?.focus()

    const handleChange = (next: FormAnswers) => {
        setRefusedIds([])
        setFailure(null)
        writeStoredValue(draftKey, JSON.stringify({ ...createDraft(), ...draft, title: next.title, values: next.values }))
    }

    const handleFailure = (error: unknown) => {
        if (isApiError(error) && error.status === HTTP_STATUS.UNAUTHORIZED) {
            window.location.assign(createLoginHref(createFormHref(form.id), { loginPath: LOGIN_PATH }))
            return
        }
        const refused = listRefused(error)
        setRefusedIds(refused)
        if (refused.length > 0) focusQuestion(refused[0])
        else
            setFailure(
                getErrorMessage(
                    error,
                    {
                        NETWORK: t('form.needsConnection'),
                        RATE_LIMITED: t('form.tooOften'),
                        MEMO_FORM_CLOSED: t('form.closedTitle'),
                        MEMO_VIEW_NOT_FOUND: t('form.closedTitle'),
                    },
                    t('form.sendFailed'),
                ),
            )
    }

    const handleSubmit = async (event: FormEvent) => {
        event.preventDefault()
        if (isSending) return
        setIsTried(true)
        const [firstId] = found.keys()
        if (firstId !== undefined) return focusQuestion(firstId)

        setIsSending(true)
        setFailure(null)
        try {
            const { id } = draft ?? createDraft()
            const received = await formApi.answer(form.id, { id, ...pickAnswers(form.questions, answers) })
            removeStoredValue(draftKey)
            setIsTried(false)
            setThanks(received)
        } catch (error) {
            handleFailure(error)
        } finally {
            setIsSending(false)
        }
    }

    if (thanks !== null)
        return (
            <PublicFrame>
                <Confetti />
                <PageNotice
                    title={thanks.title || t('form.sent')}
                    description={thanks.text === '' ? undefined : <span className='whitespace-pre-line'>{thanks.text}</span>}
                    media={<ClipboardCheck />}>
                    <div className='flex flex-wrap justify-center gap-2'>
                        {thanks.pageId === null ? null : (
                            <Button asChild>
                                <Link href={createPageHref(thanks.pageId, { type: 'all' })}>
                                    <FileText aria-hidden='true' />
                                    {t('form.openAnswer')}
                                </Link>
                            </Button>
                        )}
                        <Button type='button' variant='outline' onClick={() => setThanks(null)}>
                            {t('form.again')}
                        </Button>
                    </div>
                </PageNotice>
            </PublicFrame>
        )

    return (
        <PublicFrame>
            <form
                ref={formRef}
                noValidate
                onSubmit={(event) => void handleSubmit(event)}
                className='mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 py-6 md:py-10'>
                <FormBody
                    form={form}
                    name={form.title || t('database.viewType.form')}
                    answers={answers}
                    problems={problems}
                    onAnswersChange={handleChange}
                />
                <div className='flex flex-wrap items-center justify-between gap-3'>
                    <p
                        role='status'
                        className={cn(
                            'min-w-0 text-2xs leading-4 text-muted-foreground',
                            (failure !== null || problems.size > 0) && 'text-destructive',
                        )}>
                        {failure ?? (problems.size > 0 ? t('form.problems', { count: problems.size }) : t('form.draftKept'))}
                    </p>
                    <BusyButton type='submit' size='default' isBusy={isSending} icon={<Send aria-hidden='true' />}>
                        {form.submitLabel || t('form.submit')}
                    </BusyButton>
                </div>
            </form>
        </PublicFrame>
    )
}
