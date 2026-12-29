import { describe, expect, test } from 'bun:test'
import {
    createOpenForm,
    findProblems,
    type FormAnswers,
    getForm,
    isReceiving,
    listAskedProperties,
    listShownQuestions,
    NO_ANSWERS,
    pickAnswers,
    settleQuestions,
} from '@entities/memo/form/form'
import { openFormSchema } from '@entities/memo/form/form.schema'
import { formSchema, type FormQuestion, memoViewSchema } from '@entities/memo/database/database.schema'
import { createMemoOption, createMemoProperty, createMemoSource, createMemoView } from '@tests/support/create-memo-source'

const source = createMemoSource({
    id: 'rows',
    databaseId: 'party',
    properties: [
        createMemoProperty('title', { id: 'name', name: '이름' }),
        createMemoProperty('select', {
            id: 'coming',
            name: '참석',
            options: [createMemoOption({ id: 'yes', name: '가요' }), createMemoOption({ id: 'no', name: '못 가요' })],
        }),
        createMemoProperty('multi_select', {
            id: 'food',
            name: '메뉴',
            options: [createMemoOption({ id: 'meat', name: '고기' }), createMemoOption({ id: 'fish', name: '회' })],
        }),
        createMemoProperty('checkbox', { id: 'car', name: '차로 와요' }),
        createMemoProperty('email', { id: 'mail', name: '메일' }),
        createMemoProperty('url', { id: 'link', name: '주소' }),
        createMemoProperty('person', { id: 'who', name: '맡은 사람' }),
        createMemoProperty('created_time', { id: 'when', name: '만든 때' }),
        createMemoProperty('text', { id: 'gone', name: '지운 것', deletedAt: '2026-12-29T00:00:00.000Z' }),
    ],
})
const ask = (propertyId: string, more: Partial<FormQuestion> = {}): FormQuestion => ({
    propertyId,
    isRequired: false,
    isLong: false,
    isDropdown: false,
    ...more,
})
const openWith = (...questions: readonly FormQuestion[]) =>
    createOpenForm(createMemoView({ id: 'form', pageId: 'party', sourceId: 'rows', config: { form: formSchema.parse({ questions }) } }), source)
        .questions
const answer = (values: FormAnswers['values'], title = ''): FormAnswers => ({ title, values })
const listIds = (questions: readonly { propertyId: string }[]) => questions.map(({ propertyId }) => propertyId)

describe('양식의 질문', () => {
    test('모르는 사람이 답할 수 있는 속성만 묻고, 처음에는 모두 묻는다', () => {
        expect(listAskedProperties(source).map(({ id }) => id)).toEqual(['name', 'coming', 'food', 'car', 'mail', 'link'])
        const { isOpen, questions } = getForm(createMemoView({ id: 'form', pageId: 'party', sourceId: 'rows' }), source)
        expect(isOpen).toBe(false)
        expect(listIds(questions)).toEqual(['name', 'coming', 'food', 'car', 'mail', 'link'])
        expect(questions.filter(({ isRequired }) => isRequired)).toHaveLength(1)
    })

    test('속성의 이름을 묻고, 지운 속성은 묻지 않는다', () => {
        const questions = openWith(ask('name', { text: '누구세요?' }), ask('coming'), ask('gone'))
        expect(questions.map(({ text }) => text)).toEqual(['누구세요?', '참석'])
        expect(questions[1]?.options).toHaveLength(2)
    })

    test('앞에서 묻지 않은 것에 달린 조건과 두 번 묻는 것을 버린다', () => {
        const shownIf = { propertyId: 'coming', anyOf: ['yes'] }
        expect(settleQuestions([ask('food', { shownIf }), ask('coming')])[0]).toEqual(ask('food'))
        expect(settleQuestions([ask('coming'), ask('food', { shownIf })])[1]?.shownIf).toEqual(shownIf)
        expect(settleQuestions([ask('coming'), ask('food', { shownIf: { ...shownIf, anyOf: [] } })])[1]).toEqual(ask('food'))
        expect(listIds(settleQuestions([ask('coming'), ask('coming', { isRequired: true })]))).toEqual(['coming'])
    })

    test('조건에 맞을 때만 묻고, 묻지 않는 질문의 답에 달린 질문도 묻지 않는다', () => {
        const questions = openWith(
            ask('coming'),
            ask('car', { shownIf: { propertyId: 'coming', anyOf: ['yes'] } }),
            ask('mail', { shownIf: { propertyId: 'car', anyOf: ['true'] } }),
            ask('link', { shownIf: { propertyId: 'car', anyOf: ['false'] } }),
        )
        const show = (values: FormAnswers['values']) => listIds(listShownQuestions(questions, answer(values)))
        expect(show({})).toEqual(['coming', 'link'])
        expect(show({ coming: { select: 'yes' }, car: { checkbox: true } })).toEqual(['coming', 'car', 'mail'])
        expect(show({ coming: { select: 'no' }, car: { checkbox: true } })).toEqual(['coming', 'link'])
    })
})

describe('양식의 답', () => {
    test('빠진 답과 잘못 쓴 답을 찾는다', () => {
        const questions = openWith(
            ask('name', { isRequired: true }),
            ask('food', { maxChoices: 1 }),
            ask('mail'),
            ask('link'),
            ask('car', { isRequired: true, shownIf: { propertyId: 'food', anyOf: ['meat'] } }),
        )
        expect([...findProblems(questions, NO_ANSWERS)]).toEqual([['name', 'missing']])
        const wrong = answer({ food: { multi_select: ['meat', 'fish'] }, mail: { email: 'sky' }, link: { url: 'gumyo.net' } }, ' ')
        expect([...findProblems(questions, wrong)]).toEqual([
            ['name', 'missing'],
            ['food', 'tooMany'],
            ['mail', 'email'],
            ['link', 'url'],
            ['car', 'missing'],
        ])
        expect(findProblems(questions, answer({ mail: { email: 'sky@example.com' }, link: { url: 'https://gumyo.net' } }, '하늘')).size).toBe(0)
    })

    test('묻는 것의 답만 보낸다', () => {
        const questions = openWith(ask('name'), ask('coming'), ask('food', { shownIf: { propertyId: 'coming', anyOf: ['yes'] } }))
        const answers = answer({ coming: { select: 'no' }, food: { multi_select: ['meat'] } }, ' 하늘 ')
        expect(pickAnswers(questions, answers)).toEqual({ title: '하늘', values: { coming: { select: 'no' } } })
        expect(pickAnswers(questions.slice(1), answers).title).toBe('')
    })
})

describe('양식', () => {
    test('연 양식은 마감까지 답을 받는다', () => {
        const now = Date.parse('2026-12-30T00:00:00.000Z')
        expect(isReceiving({ isOpen: false }, now)).toBe(false)
        expect(isReceiving({ isOpen: true, closesAt: null }, now)).toBe(true)
        expect(isReceiving({ isOpen: true, closesAt: '2026-12-31T00:00:00.000Z' }, now)).toBe(true)
        expect(isReceiving({ isOpen: true, closesAt: '2026-12-29T00:00:00.000Z' }, now)).toBe(false)
    })

    test('hub 가 빼고 보낸 빈 글을 채우고, 앱이 모르는 것을 남긴다', () => {
        const { config } = memoViewSchema.parse({
            ...createMemoView({ id: 'form', pageId: 'party', sourceId: 'rows', type: 'form' }),
            config: { form: { isOpen: true, audience: 'anyone', questions: [{ propertyId: 'name' }], isAnonymous: false, later: 1 } },
        })
        expect(config.form).toMatchObject({ title: '', doneText: '', questions: [ask('name')], later: 1 })
    })

    test('앱이 모르는 종류의 질문은 묻지 않는다', () => {
        const form = openFormSchema.parse({
            id: 'form',
            title: '',
            description: '',
            submitLabel: '',
            audience: 'anyone',
            isAnonymous: false,
            questions: [
                { propertyId: 'where', type: 'later', text: '어디서' },
                { propertyId: 'name', type: 'title', text: '이름', isRequired: true },
            ],
        })
        expect(listIds(form.questions)).toEqual(['name'])
    })
})
