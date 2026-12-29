'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'
import type { FormQuestion, MemoForm, MemoSource, MemoView } from '@entities/memo/database/database.schema'
import { createQuestion, getForm, isReceiving, listAskedProperties, settleQuestions } from '@entities/memo/form/form'
import { useStructureCommands } from '@features/memo/database/use-structure-commands'
import type { AskedQuestion } from '@features/memo/form/question-fields'
import { reorderItems } from '@features/sortable-rows/reorder'
import { copyText } from '@shared/lib/copy-text'
import { createFormHref } from '@shared/memo/lib/public-address'

/** What the user can do with a form of theirs. */
export const useFormCommands = (view: MemoView, source: MemoSource) => {
    /** A form that ends while the user looks at it says so the next time. */
    const [seenAt] = useState(() => Date.now())

    const t = useTranslations('memo.form')
    const { changeViewConfig } = useStructureCommands()

    const form = getForm(view, source)
    const properties = listAskedProperties(source)
    const asked = form.questions.flatMap((question): readonly AskedQuestion[] => {
        const property = properties.find(({ id }) => id === question.propertyId)
        return property === undefined ? [] : [{ question, property }]
    })
    const isOpen = isReceiving(form, seenAt)

    const change = (changes: Partial<MemoForm>) => changeViewConfig(view, { form: { ...form, ...changes } })
    const save = (questions: readonly FormQuestion[]) => change({ questions: settleQuestions(questions) })
    const questions = asked.map(({ question }) => question)

    return {
        form,
        asked,
        isOpen,
        left: properties.filter(({ id }) => !questions.some(({ propertyId }) => propertyId === id)),
        change,
        /** An end that has passed would keep the form closed. */
        toggleOpen: () => {
            const canStillClose = isReceiving({ ...form, isOpen: true }, Date.now())
            change(isOpen ? { isOpen: false } : { isOpen: true, closesAt: canStillClose ? form.closesAt : null })
        },
        copyAddress: () =>
            copyText(new URL(createFormHref(view.id), window.location.origin).href, {
                success: t(isOpen ? 'copied' : 'copiedClosed'),
                error: t('copyFailed'),
            }),
        addQuestion: (property: AskedQuestion['property']) => save([...questions, createQuestion(property)]),
        removeQuestion: (propertyId: string) => save(questions.filter((question) => question.propertyId !== propertyId)),
        moveQuestion: (from: number, to: number) => save(reorderItems([...questions], { from, to })),
        changeQuestion: (propertyId: string, changes: Partial<FormQuestion>) =>
            save(questions.map((question) => (question.propertyId === propertyId ? { ...question, ...changes } : question))),
    }
}

export type FormCommands = ReturnType<typeof useFormCommands>
