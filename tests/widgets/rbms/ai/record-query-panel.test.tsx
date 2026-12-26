import { afterEach, expect, mock, test } from 'bun:test'
import { fireEvent, screen, within } from '@testing-library/react'
import ko from '@shared/rbms/messages/ko.json'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createRecordAnswer, createRecordRow, UNPLAYED_ROW, USAGE } from '@tests/support/rbms/ai-answers'
import { answerAi, failWith, listChanges, mockAiScreen, renderScreen } from '@tests/support/rbms/ai-screen'

mockAiScreen()

const { showError } = setUpFakeToast()
const { RecordQueryPanel } = await import('@widgets/rbms/ai/record-query-panel')

const { recordQuery, recordQueryEditor } = ko.ai
const getValueField = (index: number) => screen.getByLabelText<HTMLInputElement>(`조건 ${index} 값`)

const ask = (question: string) => {
    fireEvent.change(screen.getByLabelText(recordQuery.questionLabel), { target: { value: question } })
    fireEvent.click(screen.getByRole('button', { name: recordQuery.makeConditions }))
}

afterEach(() => {
    mock.restore()
})

test('질문은 한 번만 보내고 해석, 사용량, 조건, 결과를 보인다', async () => {
    const calls = answerAi({ 'POST /record-query': () => createRecordAnswer(), 'GET /usage': () => USAGE })
    renderScreen(<RecordQueryPanel />)
    expect(screen.getByRole<HTMLButtonElement>('button', { name: recordQuery.makeConditions }).disabled).toBe(true)
    ask('  하드 이상  ')

    expect(await screen.findByText('하드 이상인 판을 최근 순으로 보입니다.')).toBeTruthy()
    expect(screen.getByText(/입력 300 · 출력 50 토큰/)).toBeTruthy()
    expect(getValueField(1).value).toBe('Hard')
    expect(screen.getByRole('link', { name: 'Alpha' }).getAttribute('href')).toBe(`/charts/${'f'.repeat(64)}`)
    expect(screen.getByText('90.00%')).toBeTruthy()
    expect(listChanges(calls)).toEqual([{ method: 'POST', path: '/record-query', body: { question: '하드 이상' } }])
})

test('고친 조건은 AI 를 부르지 않는 주소로 보낸다', async () => {
    const calls = answerAi({
        'POST /record-query': () => createRecordAnswer(),
        'POST /record-query/run': () => createRecordAnswer({ plan: { ...createRecordAnswer().plan, explanation: null }, ai: null }),
        'GET /usage': () => USAGE,
    })
    renderScreen(<RecordQueryPanel />)
    ask('하드 이상')
    await screen.findByLabelText('조건 1 값')

    fireEvent.change(getValueField(1), { target: { value: 'Easy' } })
    fireEvent.click(screen.getByRole('button', { name: recordQueryEditor.add }))
    fireEvent.change(getValueField(2), { target: { value: 'Failed' } })
    fireEvent.click(screen.getByRole('button', { name: '조건 2 지우기' }))
    fireEvent.change(screen.getByLabelText(recordQueryEditor.limitLabel), { target: { value: '7' } })
    fireEvent.click(screen.getByRole('button', { name: recordQueryEditor.run }))

    expect(await screen.findByText(recordQuery.editedRun)).toBeTruthy()
    expect(listChanges(calls)[1]).toEqual({
        method: 'POST',
        path: '/record-query/run',
        body: { filters: [{ field: 'lamp', op: 'gte', value: 'Easy' }], sort_field: 'played_at', sort_dir: 'desc', limit: 7 },
    })
    expect(getValueField(1).value).toBe('Easy')
})

test('검사에 걸린 조건에만 이유를 보이고, 앞의 조건을 지워도 그 조건에 남는다', async () => {
    const plan = {
        ...createRecordAnswer().plan,
        filters: [
            { field: 'bp' as const, op: 'lte' as const, value: '5' },
            { field: 'level' as const, op: 'eq' as const, value: '99' },
        ],
    }
    answerAi({
        'POST /record-query': () => createRecordAnswer({ plan, issues: [{ index: 1, reason: 'value_invalid' }], result: null }),
        'GET /usage': () => USAGE,
    })
    renderScreen(<RecordQueryPanel />)
    ask('99')

    expect(await screen.findByText(recordQuery.issuesAlert)).toBeTruthy()
    expect(within(screen.getByRole('listitem', { name: '조건 2' })).getByRole('alert').textContent).toBe(ko.pages.ai.queryIssue.value_invalid)
    expect(within(screen.getByRole('listitem', { name: '조건 1' })).queryByRole('alert') === null).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: '조건 1 지우기' }))
    expect(within(screen.getByRole('listitem', { name: '조건 1' })).getByRole('alert')).toBeTruthy()
})

test('항목을 바꾸면 그 항목에 쓸 수 있는 비교로 바꾸고, 태그와 훈련곡은 골라서 넣는다', async () => {
    answerAi({ 'POST /record-query': () => createRecordAnswer(), 'GET /usage': () => USAGE })
    renderScreen(<RecordQueryPanel />)
    ask('하드 이상')
    const field = await screen.findByLabelText('조건 1 항목')

    fireEvent.change(field, { target: { value: 'title' } })
    expect(screen.getByLabelText<HTMLSelectElement>('조건 1 비교').value).toBe('contains')
    fireEvent.change(field, { target: { value: 'tag' } })
    expect(within(screen.getByLabelText('조건 1 값')).getByRole('option', { name: '트릴' })).toBeTruthy()
    fireEvent.change(field, { target: { value: 'training' } })
    expect(within(screen.getByLabelText('조건 1 값')).getByRole('option', { name: recordQueryEditor.trainingValue.false })).toBeTruthy()
})

test('치지 않은 곡은 링크 없이 NO PLAY 로 보인다', async () => {
    answerAi({
        'POST /record-query': () => createRecordAnswer({ result: { source: 'table', rows: [UNPLAYED_ROW, createRecordRow()] } }),
        'GET /usage': () => USAGE,
    })
    renderScreen(<RecordQueryPanel />)
    ask('안 친 곡')

    expect(await screen.findByText('Unplayed')).toBeTruthy()
    expect(screen.queryByRole('link', { name: 'Unplayed' }) === null).toBe(true)
    expect(screen.getByText('NO PLAY')).toBeTruthy()
})

test('AI 의 실패는 서버의 문장이 아니라 화면의 문구로 보이고 토스트는 띄우지 않는다', async () => {
    const failure = mock()
        .mockReturnValueOnce(failWith(429, 'AI_PROVIDER_RATE_LIMITED', { retry_after_seconds: 17 }))
        .mockReturnValue(failWith(422, 'AI_MODEL_UNAVAILABLE', { reason: 'model_unavailable' }))
    answerAi({ 'POST /record-query': failure, 'GET /usage': () => USAGE })
    renderScreen(<RecordQueryPanel />)
    ask('하드 이상')

    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toContain(ko.server.error.AI_PROVIDER_RATE_LIMITED)
    expect(alert.textContent).toContain('17초 뒤')
    expect(within(alert).queryByRole('link') === null).toBe(true)

    ask('다시')
    expect((await screen.findByRole('link', { name: ko.pages.ai.failureNotice.openSettings })).getAttribute('href')).toBe('/settings?tab=ai')
    expect(screen.getByText(ko.pages.ai.failureNotice.reselectModel)).toBeTruthy()
    expect(showError).not.toHaveBeenCalled()
})
