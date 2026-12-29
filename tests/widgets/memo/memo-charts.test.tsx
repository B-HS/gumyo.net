import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { chartSchema, type MemoChart, type MemoView, type MemoViewConfig } from '@entities/memo/database/database.schema'
import { SetLocaleContext } from '@shared/i18n/use-set-locale'
import memoKo from '@shared/memo/messages/ko.json'
import { createMemoFolder, createMemoPage } from '@tests/support/create-memo-page'
import { createMemoOption, createMemoProperty, createMemoSource, createMemoView } from '@tests/support/create-memo-source'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeMemoHub } from '@tests/support/fake-memo-hub'
import { mockMemoNavigation } from '@tests/support/memo-navigation'
import { mockNextIntl } from '@tests/support/next-intl'

const PATIENCE = { timeout: 10_000 }
const USER = { id: 'user-1', name: '김하늘', email: 'sky@example.com', role: 'admin' }

mock.module('@entities/auth/auth-client', () => ({
    authClient: { signOut: mock(), getSession: async () => ({ data: { user: USER, permissions: {} }, error: null }) },
}))
mockMemoNavigation()
mockNextIntl(memoKo)

const { MemoApp } = await import('@widgets/memo/memo-app/memo-app.client')

const PROPERTIES = [
    createMemoProperty('title', { id: 'name', name: '이름' }),
    createMemoProperty('select', {
        id: 'kind',
        name: '분류',
        options: [createMemoOption({ id: 'food', name: '식비' }), createMemoOption({ id: 'ride', name: '교통', position: 'a1' })],
    }),
    createMemoProperty('checkbox', { id: 'card', name: '카드' }),
    createMemoProperty('number', { id: 'cost', name: '금액', config: { number: { unit: 'won', shape: 'number' } } }),
]
const createSpent = (id: string, title: string, kind: string, cost: number, isCard: boolean) =>
    createMemoPage({
        id,
        title,
        parentId: 'money',
        sourceId: 'rows',
        position: id,
        values: { kind: { select: kind }, cost: { number: cost }, ...(isCard ? { card: { checkbox: true } } : {}) },
    })
const BY_KIND = { propertyId: 'kind', by: 'value', direction: 'asc', hidesEmpty: true } as const
const BY_CARD = { propertyId: 'card', by: 'value', direction: 'asc' } as const
const SUM = { propertyId: 'cost', function: 'sum' } as const

const createChart = (chart: Partial<MemoChart>): MemoChart => ({ ...chartSchema.parse({}), ...chart })
const press = (element: HTMLElement) => act(async () => fireEvent.click(element))
const choose = (label: string, value: string) =>
    act(async () => fireEvent.change(screen.getByRole('combobox', { name: label }), { target: { value } }))
const listBars = (name: string) =>
    within(screen.getByRole('list', { name }))
        .getAllByRole('button')
        .map((button) => button.getAttribute('aria-label') ?? button.textContent)
const countMarks = () => document.querySelectorAll('[data-slot=chart-mark]').length

const start = async (config: MemoViewConfig, view: Partial<MemoView> = {}) => {
    const path = '/app/p/money'
    window.history.replaceState(null, '', path)
    const hub = setUpFakeMemoHub({
        pages: [
            createMemoFolder({ id: 'notes', systemName: 'notes', title: '메모', position: 'a0' }),
            createMemoPage({ id: 'money', kind: 'database', title: '가계부', parentId: 'notes' }),
            createSpent('a', '점심', 'food', 9000, true),
            createSpent('b', '장보기', 'food', 31000, false),
            createSpent('c', '기차표', 'ride', 20000, true),
        ],
        sources: [createMemoSource({ id: 'rows', databaseId: 'money', properties: PROPERTIES })],
        views: [createMemoView({ id: 'spent', pageId: 'money', sourceId: 'rows', type: 'chart', config, ...view })],
    })
    const Wrapper = createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } }))
    render(
        <Wrapper>
            <SetLocaleContext value={() => undefined}>
                <TooltipProvider>
                    <MemoApp user={USER} renderedAddress={path} defaultCollapsed={false} />
                </TooltipProvider>
            </SetLocaleContext>
        </Wrapper>,
    )
    return hub
}

beforeEach(() => {
    window.innerWidth = 1440
})

afterEach(() => {
    cleanup()
    mock.restore()
    window.localStorage.clear()
})

describe('차트', () => {
    test('막대마다 세고, 누르면 그 행들이 나온다', async () => {
        await start({ group: BY_KIND, chart: createChart({ value: SUM }) })
        await screen.findByRole('list', { name: '분류별 금액 합' }, PATIENCE)
        expect(listBars('분류별 금액 합')).toEqual(['식비 ₩40,000', '교통 ₩20,000'])
        expect(countMarks()).toBe(2)

        await press(screen.getByRole('button', { name: '식비 ₩40,000' }))
        const dialog = await screen.findByRole('dialog', { name: '식비' })
        expect(within(dialog).getByText('₩40,000, 2행')).toBeDefined()
        expect(
            within(dialog)
                .getAllByRole('link')
                .map(({ textContent }) => textContent),
        ).toEqual(['점심', '장보기'])
        await press(within(dialog).getByRole('link', { name: '장보기' }))
        await waitFor(() => expect(screen.queryAllByRole('dialog')).toHaveLength(0))
        expect(window.location.search).toContain('row=b')
    })

    test('색으로 나누면 이름을 함께 적고, 같은 숫자를 표로도 보인다', async () => {
        await start({ group: BY_KIND, subgroup: BY_CARD, chart: createChart({ value: SUM, lines: [{ value: 30000, label: '목표', color: null }] }) })
        await screen.findByRole('list', { name: '분류별 금액 합' }, PATIENCE)
        expect(listBars('분류별 금액 합')).toEqual(['식비 ₩40,000, 체크 안 함 ₩31,000, 체크함 ₩9,000', '교통 ₩20,000, 체크 안 함 ₩0, 체크함 ₩20,000'])
        expect(within(screen.getByRole('list', { name: '색이 뜻하는 것' })).getAllByRole('listitem')).toHaveLength(2)
        expect(countMarks()).toBe(3)
        expect(screen.getByText('목표 ₩30,000')).toBeDefined()

        await press(screen.getByRole('button', { name: '표로 보기' }))
        const table = screen.getByRole('table', { name: '분류별 금액 합' })
        expect(
            within(table)
                .getAllByRole('row')
                .map((row) => row.textContent),
        ).toEqual(['분류체크 안 함체크함전체', '식비₩31,000₩9,000₩40,000', '교통₩0₩20,000₩20,000', '목표 ₩30,000'])
        await press(screen.getByRole('button', { name: '차트로 보기' }))
        expect(countMarks()).toBe(3)
    })

    test('꺾은선, 가로 막대, 도넛, 숫자로 바꾸고 셀 것을 고르면 저장된다', async () => {
        const hub = await start({ group: BY_KIND })
        await screen.findByRole('list', { name: '분류별 행 수' }, PATIENCE)
        await press(screen.getByRole('button', { name: '모양' }))
        await choose('무엇을 셀까요', 'cost')
        expect(listBars('분류별 금액 합')).toEqual(['식비 ₩40,000', '교통 ₩20,000'])
        await choose('계산', 'average')
        expect(listBars('분류별 금액 평균')).toEqual(['식비 ₩20,000', '교통 ₩20,000'])
        await choose('계산', 'sum')
        await choose('순서', 'ascending')
        expect(listBars('분류별 금액 합')).toEqual(['교통 ₩20,000', '식비 ₩40,000'])

        await choose('차트 종류', 'line')
        expect(countMarks()).toBe(1)
        await choose('차트 종류', 'bar')
        expect(countMarks()).toBe(2)
        await choose('차트 종류', 'donut')
        expect(listBars('분류별 금액 합')).toEqual(['교통₩20,00033.3%', '식비₩40,00066.7%'])
        await choose('차트 종류', 'number')
        expect(screen.getByText('₩60,000')).toBeDefined()
        expect(screen.queryByRole('combobox', { name: '묶기' })).toBeNull()
        await waitFor(() => expect(hub.structure.getView('spent')?.config.chart).toMatchObject({ type: 'number', value: SUM, sort: 'ascending' }))
    })

    test('모양 창에서 축과 기준선과 글을 정하고, 숫자가 없는 기준선은 버린다', async () => {
        const hub = await start({ group: BY_KIND, chart: createChart({ value: SUM }) })
        await screen.findByRole('list', { name: '분류별 금액 합' }, PATIENCE)
        await press(screen.getByRole('button', { name: '모양' }))
        await press(screen.getByRole('button', { name: '차트 모양' }))
        const dialog = await screen.findByRole('dialog', { name: '차트 모양' })
        const fill = (label: string, value: string, at = 0) =>
            act(async () => {
                const field = within(dialog).getAllByLabelText(label)[at]
                if (field !== undefined) fireEvent.change(field, { target: { value } })
            })
        await fill('축의 시작', '50000')
        await fill('축의 끝', '10000')
        expect(within(dialog).getByText('시작이 끝보다 작아야 합니다.')).toBeDefined()
        expect(within(dialog).getByRole<HTMLButtonElement>('button', { name: '저장' }).disabled).toBe(true)
        await fill('축의 시작', '')
        await fill('축의 끝', '50000')
        await fill('설명', '한 달 동안 쓴 돈')
        await press(within(dialog).getByRole('switch', { name: '눈금선 보이기' }))
        await press(within(dialog).getByRole('button', { name: '기준선 추가' }))
        await press(within(dialog).getByRole('button', { name: '기준선 추가' }))
        await fill('값', '30000')
        await fill('이름', '목표')
        await press(within(dialog).getByRole('button', { name: '저장' }))

        await waitFor(() =>
            expect(hub.structure.getView('spent')?.config.chart).toMatchObject({
                min: null,
                max: 50000,
                hasGrid: false,
                caption: '한 달 동안 쓴 돈',
                lines: [{ value: 30000, label: '목표', color: null }],
            }),
        )
        expect(screen.getByText('목표 ₩30,000')).toBeDefined()
        expect(screen.getByText('한 달 동안 쓴 돈')).toBeDefined()
    })

    test('묶을 것이 없으면 어떻게 하면 되는지 알린다', async () => {
        await start({ group: { ...BY_KIND, hidden: ['food', 'ride'] } })
        expect(await screen.findByText('그릴 것이 없습니다', {}, PATIENCE)).toBeDefined()
    })
})
