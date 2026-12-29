import { listProperties } from '@entities/memo/database/database-parts'
import {
    type FormQuestion,
    formSchema,
    type MemoForm,
    type MemoProperty,
    type MemoSource,
    type MemoView,
} from '@entities/memo/database/database.schema'
import { ASKED_TYPES, type AskedType, type OpenForm, type OpenQuestion } from '@entities/memo/form/form.schema'
import type { MemoValue } from '@entities/memo/database/value.schema'

/** What somebody has written so far. The answer to the question about the title is not a value. */
export type FormAnswers = { title: string; values: Readonly<Record<string, MemoValue>> }

export const NO_ANSWERS: FormAnswers = { title: '', values: {} }

const isAskedType = (type: string): type is AskedType => ASKED_TYPES.some((asked) => asked === type)

/** The properties that a form can ask for. */
export const listAskedProperties = (source: MemoSource): readonly MemoProperty[] =>
    listProperties(source).filter(({ type, madeBy }) => madeBy === undefined && isAskedType(type))

export const createQuestion = ({ id, type }: Pick<MemoProperty, 'id' | 'type'>): FormQuestion => ({
    propertyId: id,
    isRequired: type === 'title',
    isLong: false,
    isDropdown: false,
})

/** A form that nobody has touched yet asks for everything that it can. */
export const getForm = ({ config }: Pick<MemoView, 'config'>, source: MemoSource): MemoForm =>
    config.form ?? { ...formSchema.parse({}), questions: listAskedProperties(source).map(createQuestion) }

/** Whether somebody can answer it at `now`. */
export const isReceiving = ({ isOpen, closesAt }: Pick<MemoForm, 'isOpen' | 'closesAt'>, now: number) =>
    isOpen && (!closesAt || Date.parse(closesAt) > now)

/** Only what was asked before can decide whether a question is there, and no property is asked for twice. */
export const settleQuestions = (questions: readonly FormQuestion[]): readonly FormQuestion[] =>
    questions
        .filter(({ propertyId }, index) => questions.findIndex((other) => other.propertyId === propertyId) === index)
        .map(({ shownIf, ...question }, index, kept) => {
            const isKnown = kept.slice(0, index).some(({ propertyId }) => propertyId === shownIf?.propertyId)
            return isKnown && shownIf && shownIf.anyOf.length > 0 ? { ...question, shownIf } : question
        })

/** The same as the hub makes of it for those who answer. */
export const createOpenForm = (view: MemoView, source: MemoSource): OpenForm => {
    const { title, description, submitLabel, audience, isAnonymous, questions } = getForm(view, source)
    const properties = listProperties(source)
    return {
        id: view.id,
        title,
        description,
        submitLabel,
        audience,
        isAnonymous,
        questions: questions.flatMap((question): readonly OpenQuestion[] => {
            const property = properties.find(({ id }) => id === question.propertyId)
            if (property === undefined || !isAskedType(property.type)) return []
            const { propertyId, text, description: hint, isRequired, isLong, isDropdown, maxChoices, shownIf } = question
            return [
                {
                    propertyId,
                    type: property.type,
                    text: text || property.name,
                    description: hint ?? '',
                    isRequired,
                    isLong,
                    isDropdown,
                    maxChoices,
                    shownIf,
                    options: property.options.map(({ id, name, color }) => ({ id, name, color })),
                },
            ]
        }),
    }
}

const isMet = ({ shownIf }: Pick<OpenQuestion, 'shownIf'>, values: FormAnswers['values']) => {
    if (!shownIf) return true
    const value = values[shownIf.propertyId]
    if (value !== undefined && 'select' in value) return shownIf.anyOf.includes(value.select)
    if (value !== undefined && 'status' in value) return shownIf.anyOf.includes(value.status)
    if (value !== undefined && 'multi_select' in value) return value.multi_select.some((id) => shownIf.anyOf.includes(id))
    if (value !== undefined && !('checkbox' in value)) return false
    return shownIf.anyOf.includes(`${value?.checkbox === true}`)
}

/** The questions that are there with these answers. An answer to a question that is gone counts for nothing. */
export const listShownQuestions = (questions: readonly OpenQuestion[], { values }: FormAnswers): readonly OpenQuestion[] =>
    questions.reduce<{ shown: readonly OpenQuestion[]; counted: FormAnswers['values'] }>(
        ({ shown, counted }, question) => {
            if (!isMet(question, counted)) return { shown, counted }
            const value = values[question.propertyId]
            return { shown: [...shown, question], counted: value === undefined ? counted : { ...counted, [question.propertyId]: value } }
        },
        { shown: [], counted: {} },
    ).shown

export type AnswerProblem = 'missing' | 'tooMany' | 'email' | 'url'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const WEB_ADDRESS = /^https?:\/\/\S+$/i

const findProblem = (question: OpenQuestion, { title, values }: FormAnswers): AnswerProblem | null => {
    const value = values[question.propertyId]
    const isAnswered = question.type === 'title' ? title.trim() !== '' : value !== undefined
    if (!isAnswered) return question.isRequired ? 'missing' : null
    if (value === undefined) return null
    if ('multi_select' in value && question.maxChoices && value.multi_select.length > question.maxChoices) return 'tooMany'
    if ('email' in value && !EMAIL.test(value.email)) return 'email'
    return 'url' in value && !WEB_ADDRESS.test(value.url) ? 'url' : null
}

/** What stands in the way of sending the answers, by property. */
export const findProblems = (questions: readonly OpenQuestion[], answers: FormAnswers): ReadonlyMap<string, AnswerProblem> =>
    new Map(
        listShownQuestions(questions, answers).flatMap((question) => {
            const problem = findProblem(question, answers)
            return problem === null ? [] : [[question.propertyId, problem] as const]
        }),
    )

/** Only the answers to the questions that are there. */
export const pickAnswers = (questions: readonly OpenQuestion[], answers: FormAnswers): FormAnswers => {
    const shown = listShownQuestions(questions, answers)
    return {
        title: shown.some(({ type }) => type === 'title') ? answers.title.trim() : '',
        values: Object.fromEntries(shown.flatMap(({ propertyId }) => (answers.values[propertyId] ? [[propertyId, answers.values[propertyId]]] : []))),
    }
}
