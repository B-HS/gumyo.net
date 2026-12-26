import { afterEach, expect, mock, test } from 'bun:test'
import { fireEvent, screen, waitFor } from '@testing-library/react'
import ko from '@shared/rbms/messages/ko.json'
import {
    createCredential,
    createPracticeFolder,
    createProfile,
    createTrainingList,
    createUserSetting,
    createWeekly,
    USAGE,
} from '@tests/support/rbms/ai-answers'
import { answerAi, failWith, listChanges, mockAiScreen, renderScreen } from '@tests/support/rbms/ai-screen'

const { state } = mockAiScreen()
const { AiActiveProviderPanel } = await import('@widgets/rbms/ai/ai-active-provider-panel')
const { AiHubTabs } = await import('@widgets/rbms/ai/ai-hub-tabs')
const { AiReadyGate } = await import('@widgets/rbms/ai/ai-ready-gate')

const { setup } = ko.pages.ai
const { activeProvider } = ko.ai
const GATE_ROUTES = {
    'GET /credentials': () => [createCredential()],
    'GET /settings': () => createUserSetting(),
    'GET /usage': () => USAGE,
}

const renderGate = () =>
    renderScreen(
        <AiReadyGate>
            <AiActiveProviderPanel />
            <p>기능</p>
        </AiReadyGate>,
    )

afterEach(() => {
    state.search = ''
    mock.restore()
})

test('키가 없으면 설정의 AI 탭으로 안내하고 기능은 그리지 않는다', async () => {
    answerAi({ ...GATE_ROUTES, 'GET /credentials': () => [] })
    renderGate()

    expect((await screen.findByRole('link', { name: setup.no_key.action })).getAttribute('href')).toBe('/settings?tab=ai')
    expect(screen.queryByText('기능') === null).toBe(true)
})

test('기본 공급자에 모델이 없으면 다른 키에 모델이 있어도 막는다', async () => {
    answerAi({
        ...GATE_ROUTES,
        'GET /credentials': () => [createCredential({ provider: 'anthropic', model: null }), createCredential()],
        'GET /settings': () => createUserSetting({ default_provider: 'anthropic' }),
    })
    renderGate()

    expect(await screen.findByText(setup.no_model.title)).toBeTruthy()
    expect(screen.queryByText('기능') === null).toBe(true)
})

test('쓸 수 있는 키가 있으면 모델과 오늘 호출을 보이고 AI 는 부르지 않는다', async () => {
    const calls = answerAi(GATE_ROUTES)
    renderGate()

    expect(await screen.findByText('기능')).toBeTruthy()
    expect(screen.getByText('gpt-test')).toBeTruthy()
    expect(await screen.findByText('12 / 30 회')).toBeTruthy()
    expect(screen.getByRole('link', { name: activeProvider.settingsLink }).getAttribute('href')).toBe('/settings?tab=ai')
    expect(listChanges(calls)).toEqual([])
})

test('설정을 읽지 못하면 키가 없다고 하지 않고 다시 시도하게 한다', async () => {
    const credentials = mock().mockReturnValueOnce(failWith(500, 'INTERNAL_ERROR')).mockReturnValue([])
    answerAi({ ...GATE_ROUTES, 'GET /credentials': credentials })
    renderGate()

    expect(await screen.findByText(ko.ai.readyGate.loadError)).toBeTruthy()
    expect(screen.queryByText(setup.no_key.title) === null).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: ko.pages.shared.retry }))
    expect(await screen.findByText(setup.no_key.title)).toBeTruthy()
})

test('탭 아홉 개를 보이고 모르는 탭의 주소는 첫 탭을 연다', () => {
    state.search = 'tab=nope'
    answerAi(GATE_ROUTES)
    renderScreen(<AiHubTabs />)

    expect(screen.getAllByRole('tab').map(({ textContent }) => textContent)).toEqual(Object.values(ko.pages.ai.hubTab))
    expect(screen.getByRole('tab', { selected: true }).textContent).toBe(ko.pages.ai.hubTab.query)
})

test('탭을 고르면 주소에 적고 약점은 뺀다', () => {
    window.history.replaceState(null, '', '/ai?tab=training&focus=lane:1')
    state.search = 'tab=weekly'
    answerAi({ 'GET /weekly': () => createWeekly() })
    renderScreen(<AiHubTabs />)
    fireEvent.mouseDown(screen.getByRole('tab', { name: ko.pages.ai.hubTab.report }))

    expect(window.location.search).toBe('?tab=report')
})

test('약점이 든 추천 주소는 연습 폴더를 그 약점으로 연다', async () => {
    state.search = 'tab=recommend&focus=tag:trill'
    const calls = answerAi({
        'GET /profile': () => createProfile(),
        'GET /practice-folder': () => createPracticeFolder({ source: 'weakness', focus_key: 'tag:trill' }),
    })
    renderScreen(<AiHubTabs />)

    await waitFor(() => expect(calls.some(({ path }) => path.endsWith('/practice-folder?source=weakness&focus_key=tag%3Atrill'))).toBe(true))
    expect(screen.getByRole<HTMLSelectElement>('combobox', { name: ko.ai.practiceFolder.weaknessLabel }).value).toBe('tag:trill')
})

test('약점이 빈 값인 추천 주소는 다음 도전 후보로 연다', async () => {
    state.search = 'tab=recommend&focus='
    const calls = answerAi({ 'GET /practice-folder': () => createPracticeFolder() })
    renderScreen(<AiHubTabs />)

    expect((await screen.findByRole<HTMLSelectElement>('combobox', { name: ko.ai.practiceFolder.sourceLabel })).value).toBe('recommend')
    await waitFor(() => expect(calls.some(({ path }) => path.endsWith('/practice-folder?source=recommend'))).toBe(true))
    expect(calls.some(({ path }) => path.includes('source=weakness'))).toBe(false)
})

test('약점이 든 훈련곡 주소는 그 약점을 고른 채 연다', async () => {
    state.search = 'tab=training&focus=lane:1'
    answerAi({ 'GET /profile': () => createProfile(), 'GET /training-charts': () => createTrainingList() })
    renderScreen(<AiHubTabs />)

    expect((await screen.findByRole<HTMLSelectElement>('combobox', { name: ko.pages.ai.training.form.focusLabel })).value).toBe('lane:1')
})

test('다른 탭의 자료는 읽지 않는다', async () => {
    state.search = 'tab=weekly'
    const calls = answerAi({ 'GET /weekly': () => createWeekly() })
    renderScreen(<AiHubTabs />)
    await screen.findByText(ko.ai.weekly.inProgress)

    expect(calls.map(({ path }) => path)).toEqual(['/api/fe/me/ai/weekly'])
})
