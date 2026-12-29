import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import * as nextServer from 'next/server'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { SetLocaleContext } from '@shared/i18n/use-set-locale'
import memoKo from '@shared/memo/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

mock.module('next/server', () => ({ ...nextServer, connection: async () => {} }))
mock.module('next/headers', () => ({ headers: async () => new Headers(), cookies: async () => ({ get: () => undefined }) }))
mockNextIntl(memoKo)

const { default: FormPage, generateMetadata } = await import('@app/sites/memo/form/[id]/page')

const DRAFT_KEY = 'memo-form:party'
const SHAPE = { isLong: false, isDropdown: false }
const FORM = {
    id: 'party',
    title: '송년 모임',
    description: '토요일 저녁에 모입니다.',
    submitLabel: '알려 주기',
    audience: 'anyone',
    isAnonymous: false,
    questions: [
        { ...SHAPE, propertyId: 'name', type: 'title', text: '이름', isRequired: true },
        {
            ...SHAPE,
            propertyId: 'coming',
            type: 'select',
            text: '올 수 있나요?',
            isRequired: true,
            options: [
                { id: 'yes', name: '갈게요', color: 'green' },
                { id: 'no', name: '못 가요', color: null },
            ],
        },
        {
            ...SHAPE,
            propertyId: 'food',
            type: 'multi_select',
            text: '무엇을 먹을까요?',
            isRequired: false,
            maxChoices: 1,
            shownIf: { propertyId: 'coming', anyOf: ['yes'] },
            options: [
                { id: 'meat', name: '고기', color: 'red' },
                { id: 'fish', name: '회', color: 'blue' },
            ],
        },
        { ...SHAPE, propertyId: 'mail', type: 'email', text: '메일', isRequired: false },
        { ...SHAPE, propertyId: 'count', type: 'number', text: '몇 명', isRequired: false },
        { ...SHAPE, propertyId: 'car', type: 'checkbox', text: '차로 와요', isRequired: false },
    ],
}

const props = { params: Promise.resolve({ id: 'party' }) }
const readDigest = async (run: () => unknown) => {
    try {
        await run()
        return null
    } catch (error) {
        return error instanceof Error && 'digest' in error ? error.digest : error
    }
}
const start = async (answer: () => Response) => {
    const calls = stubHub(({ method }) => (method === 'GET' ? createDataResponse(FORM) : answer()))
    const page = await FormPage(props)
    render(
        <SetLocaleContext value={() => undefined}>
            <TooltipProvider>{page}</TooltipProvider>
        </SetLocaleContext>,
    )
    return { listSent: () => calls.filter(({ method }) => method === 'POST') }
}
const press = (element: HTMLElement) => act(async () => fireEvent.click(element))
const write = (label: string, value: string) => act(async () => fireEvent.change(screen.getByLabelText(label), { target: { value } }))
const send = () => press(screen.getByRole('button', { name: '알려 주기' }))

beforeEach(() => window.localStorage.clear())

afterEach(() => {
    cleanup()
    mock.restore()
    window.localStorage.clear()
})

describe('양식에 답하는 화면', () => {
    test('조건에 맞는 질문만 묻고, 답을 보낸 뒤에 고맙다고 한다', async () => {
        const { listSent } = await start(() => createDataResponse({ title: '고맙습니다', text: '메일로 알려 드릴게요.', pageId: null }))
        expect(screen.getByRole('heading', { level: 1, name: '송년 모임' })).toBeTruthy()
        expect(screen.queryByText('무엇을 먹을까요?')).toBeNull()

        await write('이름', '김서연')
        await press(screen.getByRole('radio', { name: '갈게요' }))
        await press(screen.getByRole('checkbox', { name: '고기' }))
        expect(screen.getByRole<HTMLButtonElement>('checkbox', { name: '회' }).disabled).toBe(true)
        await write('몇 명', '2')
        await press(screen.getByRole('checkbox', { name: '차로 와요' }))
        await send()

        const [sent] = listSent()
        expect(sent?.path).toBe('/api/memo/forms/party/answers')
        expect(sent?.body).toEqual({
            id: expect.any(String),
            title: '김서연',
            values: { coming: { select: 'yes' }, food: { multi_select: ['meat'] }, count: { number: 2 }, car: { checkbox: true } },
        })
        expect(screen.getByRole('heading', { name: '고맙습니다' })).toBeTruthy()
        expect(screen.getByText('메일로 알려 드릴게요.')).toBeTruthy()
        expect(window.localStorage.getItem(DRAFT_KEY)).toBeNull()

        await press(screen.getByRole('button', { name: '답 하나 더 보내기' }))
        expect(screen.getByLabelText<HTMLInputElement>('이름').value).toBe('')
    })

    test('빠진 질문을 알리고 그 자리로 간다', async () => {
        const { listSent } = await start(() => createDataResponse({ title: '', text: '', pageId: null }))
        await write('메일', 'seoyeon')
        await send()

        expect(listSent()).toHaveLength(0)
        expect(screen.getAllByText('답해 주세요.')).toHaveLength(2)
        expect(screen.getByText('메일 주소가 아닙니다.')).toBeTruthy()
        expect(screen.getByRole('status').textContent).toContain('3개')
        expect(document.activeElement).toBe(screen.getByLabelText('이름'))
    })

    test('hub 가 빠졌다고 한 질문에도 표시한다', async () => {
        await start(() =>
            Response.json(
                { success: false, error: { code: 'VALIDATION_ERROR', message: '', fields: [{ path: 'values.mail', reason: 'REQUIRED' }] } },
                { status: 400 },
            ),
        )
        await write('이름', '김서연')
        await press(screen.getByRole('radio', { name: '못 가요' }))
        await send()
        expect(screen.getAllByText('답해 주세요.')).toHaveLength(1)
        expect(document.activeElement).toBe(screen.getByLabelText('메일'))
    })

    test('보내지 못한 답은 기기에 남고, 같은 이름으로 다시 보낸다', async () => {
        const { listSent } = await start(() => createErrorResponse(409, 'MEMO_FORM_CLOSED', ''))
        await write('이름', '김서연')
        await press(screen.getByRole('radio', { name: '못 가요' }))
        await send()
        expect(screen.getByRole('status').textContent).toBe('답을 받지 않는 양식입니다')
        expect(window.localStorage.getItem(DRAFT_KEY)).toContain('김서연')

        await send()
        const ids = listSent().map(({ body }) => (typeof body === 'object' && body !== null && 'id' in body ? body.id : null))
        expect(ids).toHaveLength(2)
        expect(ids[0]).toBe(ids[1])
    })

    test('쓰던 답을 다시 보인다', async () => {
        window.localStorage.setItem(DRAFT_KEY, JSON.stringify({ id: 'draft', title: '박준호', values: { coming: { select: 'yes' } } }))
        await start(() => createDataResponse({ title: '', text: '', pageId: null }))
        expect(screen.getByLabelText<HTMLInputElement>('이름').value).toBe('박준호')
        expect(screen.getByText('무엇을 먹을까요?')).toBeTruthy()
    })

    test('닫힌 양식과 없는 양식, 로그인해야 하는 양식', async () => {
        stubHub(({ path }) => createErrorResponse(409, 'MEMO_FORM_CLOSED', path))
        expect(await generateMetadata(props)).toMatchObject({ title: '답을 받지 않는 양식입니다', robots: { index: false, follow: false } })
        mock.restore()
        stubHub(({ path }) => createErrorResponse(404, 'MEMO_VIEW_NOT_FOUND', path))
        expect(await readDigest(() => FormPage(props))).toBe('NEXT_HTTP_ERROR_FALLBACK;404')
        mock.restore()
        stubHub(({ path }) => createErrorResponse(401, 'UNAUTHORIZED', path))
        expect(await readDigest(() => FormPage(props))).toBe('NEXT_REDIRECT;replace;/login?next=%2Fform%2Fparty;307;')
    })
})
