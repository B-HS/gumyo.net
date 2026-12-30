'use client'

import { useTranslations } from 'next-intl'
import { type FC, type FormEvent, useState } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import { Input } from '@sharpening/core/components/input'
import { useAskAiRecordQuery, useRunAiRecordQuery } from '@entities/rbms/ai-record-query/ai-record-query.query'
import { AI_RECORD_QUERY_FORM_LIMIT, type AiRecordQueryAnswer } from '@entities/rbms/ai-record-query/ai-record-query.schema'
import { AiTokenUsageLine } from '@features/rbms/ai-usage/ai-token-usage-line'
import { AiFailureNotice } from '@features/rbms/ai/ai-failure-notice'
import { RecordQueryFilterEditor } from '@features/rbms/ai/record-query-filter-editor'
import { RecordQueryResults } from '@features/rbms/ai/record-query-results'
import { AI_PROVIDER_LABEL } from '@shared/constants/ai-provider'
import { BusyButton } from '@shared/ui/busy-button'
import { FormField } from '@shared/ui/form-field'
import { preventComposingEnter } from '@shared/ui/prevent-composing-enter'
import { Section } from '@shared/ui/section'

const QUESTION_ID = 'ai-record-question'
const { QUESTION_MAX_CHARS } = AI_RECORD_QUERY_FORM_LIMIT

/** Turns a question into conditions with the AI, runs them on the records of the player and lets the player correct and run them again without the AI. */
export const RecordQueryPanel: FC = () => {
    const [question, setQuestion] = useState('')
    const [answer, setAnswer] = useState<AiRecordQueryAnswer | null>(null)
    const [planVersion, setPlanVersion] = useState(0)

    const t = useTranslations('ai.recordQuery')
    const ask = useAskAiRecordQuery()
    const run = useRunAiRecordQuery()
    const trimmedQuestion = question.trim()
    const isBusy = ask.isPending || run.isPending

    const handleAsk = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        if (trimmedQuestion === '' || isBusy) return

        ask.mutate(trimmedQuestion, {
            onSuccess: (nextAnswer) => {
                setAnswer(nextAnswer)
                setPlanVersion((version) => version + 1)
            },
        })
    }

    return (
        <Section title={t('title')} contentClassName='gap-4 p-3.5'>
            <form noValidate className='flex max-w-xl flex-col items-start gap-3' onSubmit={handleAsk}>
                <FormField
                    label={t('questionLabel')}
                    htmlFor={QUESTION_ID}
                    hint={t('questionDescription', { max: QUESTION_MAX_CHARS })}
                    className='w-full'>
                    <Input
                        id={QUESTION_ID}
                        value={question}
                        maxLength={QUESTION_MAX_CHARS}
                        placeholder={t('questionPlaceholder')}
                        autoComplete='off'
                        aria-describedby={`${QUESTION_ID}-hint`}
                        onKeyDown={preventComposingEnter}
                        onChange={(event) => setQuestion(event.target.value)}
                    />
                </FormField>
                <BusyButton type='submit' isBusy={ask.isPending} busyLabel={t('interpreting')} disabled={trimmedQuestion === '' || run.isPending}>
                    {t('makeConditions')}
                </BusyButton>
            </form>
            {ask.isError ? <AiFailureNotice error={ask.error} /> : null}
            {answer === null ? null : (
                <>
                    <section aria-label={t('interpretationLabel')} className='flex flex-col gap-2 border-t border-border pt-3.5'>
                        {answer.plan.explanation ? <p className='text-xs leading-5 break-keep'>{answer.plan.explanation}</p> : null}
                        {answer.ai === null ? (
                            <p className='text-2xs leading-4 break-keep text-muted-foreground'>{t('editedRun')}</p>
                        ) : (
                            <div className='flex flex-wrap items-center gap-2'>
                                <span className='text-2xs leading-4 text-muted-foreground'>
                                    {AI_PROVIDER_LABEL[answer.ai.provider]} · <code className='font-mono wrap-anywhere'>{answer.ai.model}</code>
                                </span>
                                {answer.ai.cached ? <Badge variant='outline'>{t('cachedBadge')}</Badge> : null}
                                <AiTokenUsageLine {...answer.ai.usage} />
                            </div>
                        )}
                        {answer.issues.length > 0 ? (
                            <p role='alert' className='text-xs leading-5 break-keep text-destructive'>
                                {t('issuesAlert')}
                            </p>
                        ) : null}
                    </section>
                    <RecordQueryFilterEditor
                        key={planVersion}
                        initialPlan={answer.plan}
                        issues={answer.issues}
                        isRunning={run.isPending}
                        isDisabled={ask.isPending}
                        onRun={(plan) => run.mutate(plan, { onSuccess: setAnswer })}
                    />
                    {answer.result === null ? null : <RecordQueryResults result={answer.result} />}
                </>
            )}
        </Section>
    )
}
