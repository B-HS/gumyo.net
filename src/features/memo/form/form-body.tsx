'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { type AnswerProblem, type FormAnswers, listShownQuestions } from '@entities/memo/form/form'
import type { OpenForm } from '@entities/memo/form/form.schema'
import { FormQuestion } from '@features/memo/form/form-question'

type FormBodyProps = {
    form: OpenForm
    /** What stands over the questions. */
    name: string
    headingTag?: 'h1' | 'h2'
    answers: FormAnswers
    problems: ReadonlyMap<string, AnswerProblem>
    onAnswersChange: (answers: FormAnswers) => void
}

/** What a form says and asks. The questions that nobody has to answer yet are not there. */
export const FormBody: FC<FormBodyProps> = ({ form, name, headingTag: Heading = 'h1', answers, problems, onAnswersChange }) => {
    const t = useTranslations('memo.form')
    const shown = listShownQuestions(form.questions, answers)

    return (
        <>
            <header className='flex flex-col gap-2'>
                <Heading className='text-xl leading-snug font-semibold tracking-tight wrap-anywhere'>{name}</Heading>
                {form.description === '' ? null : (
                    <p className='text-xs leading-6 wrap-anywhere whitespace-pre-line text-muted-foreground'>{form.description}</p>
                )}
            </header>
            <div className='flex flex-col border border-border bg-card'>
                {shown.length === 0 ? <p className='p-4 text-xs leading-5 text-muted-foreground'>{t('noQuestions')}</p> : null}
                {shown.map((question) => (
                    <FormQuestion
                        key={question.propertyId}
                        question={question}
                        title={answers.title}
                        value={answers.values[question.propertyId]}
                        problem={problems.get(question.propertyId) ?? null}
                        onTitleChange={(title) => onAnswersChange({ ...answers, title })}
                        onChange={(value) => {
                            const others = Object.entries(answers.values).filter(([propertyId]) => propertyId !== question.propertyId)
                            const own = value === null ? [] : [[question.propertyId, value] as const]
                            onAnswersChange({ ...answers, values: Object.fromEntries([...others, ...own]) })
                        }}
                    />
                ))}
            </div>
        </>
    )
}
