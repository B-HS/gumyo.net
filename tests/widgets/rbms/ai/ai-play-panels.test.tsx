import { afterEach, describe, expect, mock, test } from 'bun:test'
import { fireEvent, screen, within } from '@testing-library/react'
import ko from '@shared/rbms/messages/ko.json'
import { COACH_OUTPUT, COMPARE_TOTALS, createAnswer, createCoach, createCompare, SCORE_ID, USAGE } from '@tests/support/rbms/ai-answers'
import { answerAi, failWith, listChanges, mockAiScreen, renderScreen } from '@tests/support/rbms/ai-screen'

mockAiScreen()

const { AiCoachPanel } = await import('@widgets/rbms/ai/ai-coach-panel')
const { AiComparePanel } = await import('@widgets/rbms/ai/ai-compare-panel')

const COACH_PATH = `/plays/${SCORE_ID}/coach`
const COMPARE_PATH = `/plays/${SCORE_ID}/compare`
const { coach, compare } = ko.ai
const { generate } = ko.pages.ai.interpret

afterEach(() => {
    mock.restore()
})

describe('판 코치', () => {
    test('막대를 누르면 그 구간을 보이고, AI 는 누를 때 한 번만 부른다', async () => {
        const calls = answerAi({
            [`GET ${COACH_PATH}`]: () => createCoach(),
            [`POST ${COACH_PATH}`]: () => createAnswer(COACH_OUTPUT),
            'GET /usage': () => USAGE,
        })
        renderScreen(<AiCoachPanel scoreId={SCORE_ID} />)
        expect(await screen.findByText('<b>Chart</b>')).toBeTruthy()
        fireEvent.click(screen.getByRole('button', { name: 's04 BP 4 · BAD·POOR 연속 시작' }))
        const selected = screen.getByRole('region', { name: coach.selectedLabel })
        expect(selected.textContent).toContain('s04 (16.0s~20.0s)')
        expect(listChanges(calls)).toEqual([])

        fireEvent.click(screen.getByRole('button', { name: generate }))
        expect((await screen.findByRole('list', { name: coach.diagnosisLabel })).textContent).toBe('s04: 트릴이 늦습니다. 손목을 푸세요.')
        expect(selected.textContent).toContain('손목을 푸세요.')
        expect(listChanges(calls)).toEqual([{ method: 'POST', path: COACH_PATH, body: {} }])
    })

    test('끝까지 친 판인지와 다른 게이지의 결과를 이름으로 보인다', async () => {
        answerAi({ [`GET ${COACH_PATH}`]: () => createCoach() })
        renderScreen(<AiCoachPanel scoreId={SCORE_ID} />)

        expect((await screen.findByRole('region', { name: coach.playLabel })).textContent).toContain(ko.pages.ai.runEnd.finished)
        expect(within(screen.getByRole('list', { name: coach.otherGaugesLabel })).getByText('HARD 알 수 없음')).toBeTruthy()
    })

    test('판별 데이터가 없는 판은 점수와 이유만 보인다', async () => {
        answerAi({ [`GET ${COACH_PATH}`]: () => createCoach({ analysis: null, notice: { need: 'play_trace' } }) })
        renderScreen(<AiCoachPanel scoreId={SCORE_ID} />)

        expect(await screen.findByText(/판별 데이터가 없습니다/)).toBeTruthy()
        expect(screen.getByRole<HTMLButtonElement>('button', { name: generate }).disabled).toBe(true)
        expect(screen.queryByRole('list', { name: ko.pages.ai.segmentChart.bpBySegment }) === null).toBe(true)
    })
})

describe('비교', () => {
    test('도달하지 못한 구간은 빼고 더하며 몇 구간인지 알린다', async () => {
        answerAi({ [`GET ${COMPARE_PATH}`]: () => createCompare() })
        renderScreen(<AiComparePanel scoreId={SCORE_ID} />)

        expect(await screen.findByText('이 판 EX 1,641 · 비교 판(나) EX 1,650 · 도달한 구간의 차이 -2')).toBeTruthy()
        expect(screen.getByText(/도달하지 못한 2구간/)).toBeTruthy()
        expect(screen.getByRole('list', { name: compare.segmentsLabel }).textContent).not.toContain('s01')
    })

    test('모두 도달했으면 두 판의 EX 차이다', async () => {
        const [first] = createCompare().segments
        answerAi({ [`GET ${COMPARE_PATH}`]: () => createCompare({ segments: [first] }) })
        renderScreen(<AiComparePanel scoreId={SCORE_ID} />)

        expect(await screen.findByText('이 판 EX 1,641 · 비교 판(나) EX 1,650 · 차이 -9')).toBeTruthy()
    })

    test('합계만 있으면 이유와 표를 보이고 AI 버튼을 두지 않는다', async () => {
        answerAi({
            [`GET ${COMPARE_PATH}`]: () =>
                createCompare({ mode: 'totals', reason: 'rival_not_sharing', segments: [], gap_segments: [], totals: COMPARE_TOTALS }),
        })
        renderScreen(<AiComparePanel scoreId={SCORE_ID} />)

        expect(await screen.findByText(ko.pages.ai.compareReason.rival_not_sharing)).toBeTruthy()
        expect(screen.getByRole('row', { name: /^이 판/ }).textContent).toContain('ASSIST EXHARD')
        expect(screen.getByRole('row', { name: /^비교 판/ }).textContent).toContain('LIGHT ASSIST')
        expect(screen.queryByRole('button', { name: generate }) === null).toBe(true)
    })

    test('합계 표에서는 판 이름의 열만 남는 폭을 쓴다', async () => {
        answerAi({ [`GET ${COMPARE_PATH}`]: () => createCompare({ mode: 'totals', segments: [], gap_segments: [], totals: COMPARE_TOTALS }) })
        renderScreen(<AiComparePanel scoreId={SCORE_ID} />)

        const widths = (await screen.findAllByRole('columnheader')).map(({ style }) => style.width)
        expect(widths).toHaveLength(9)
        expect(widths.map((width, index) => (width === '' ? index : null)).filter((index) => index !== null)).toEqual([0])
    })

    test('라이벌과의 비교가 실패해도 고른 라이벌과 나머지 목록은 남는다', async () => {
        answerAi({
            [`GET ${COMPARE_PATH}`]: ({ path }) => (path.includes('rival=rival') ? failWith(503, 'INTERNAL_ERROR') : createCompare()),
        })
        renderScreen(<AiComparePanel scoreId={SCORE_ID} />)
        await screen.findByRole('list', { name: compare.segmentsLabel })
        const select = screen.getByRole<HTMLSelectElement>('combobox', { name: compare.targetLabel })
        fireEvent.change(select, { target: { value: 'rival:rival' } })

        expect(await screen.findByText(compare.loadError)).toBeTruthy()
        expect(select.value).toBe('rival:rival')
        expect(within(select).getAllByRole('option')).toHaveLength(3)
    })

    test('대상을 바꾸는 동안 고르기 목록은 남고 앞의 비교는 보이지 않는다', async () => {
        const rival = Promise.withResolvers<ReturnType<typeof createCompare>>()
        answerAi({ [`GET ${COMPARE_PATH}`]: ({ path }) => (path.includes('rival=rival') ? rival.promise : createCompare()) })
        renderScreen(<AiComparePanel scoreId={SCORE_ID} />)
        await screen.findByRole('list', { name: compare.segmentsLabel })
        const select = screen.getByRole('combobox', { name: compare.targetLabel })
        fireEvent.change(select, { target: { value: 'rival:rival' } })

        expect(await screen.findByRole('status', { name: compare.switching })).toBeTruthy()
        expect(screen.queryByRole('list', { name: compare.segmentsLabel }) === null).toBe(true)
        expect(
            within(select)
                .getAllByRole('option')
                .map(({ textContent }) => textContent),
        ).toEqual([compare.bestOption, 'Rival (구간 공유)', 'Quiet (합계만)'])
        rival.resolve(createCompare({ against: 'rival' }))
        expect(await screen.findByRole('list', { name: compare.segmentsLabel })).toBeTruthy()
    })
})
