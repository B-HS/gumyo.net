import { afterEach, describe, expect, mock, test } from 'bun:test'
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import ko from '@shared/rbms/messages/ko.json'
import { setUpFakeToast } from '@tests/support/fake-toast'
import {
    createAnswer,
    createGaugeAdvice,
    createGoalPlan,
    createJudgeHabit,
    createPracticeFolder,
    createProfile,
    createRecommend,
    createReport,
    createWeekly,
    GAUGE_ADVICE_OUTPUT,
    GOALS,
    JUDGE_HABIT_OUTPUT,
    PRACTICE_OUTPUT,
    RECOMMEND_OUTPUT,
    REPORT_OUTPUT,
    USAGE,
} from '@tests/support/rbms/ai-answers'
import { answerAi, failWith, listChanges, mockAiScreen, renderScreen } from '@tests/support/rbms/ai-screen'

mockAiScreen()
setUpFakeToast()

const { AiGaugeAdvicePanel } = await import('@widgets/rbms/ai/ai-gauge-advice-panel')
const { AiGoalPanel } = await import('@widgets/rbms/ai/ai-goal-panel')
const { AiJudgeHabitPanel } = await import('@widgets/rbms/ai/ai-judge-habit-panel')
const { AiPracticeFolderPanel } = await import('@widgets/rbms/ai/ai-practice-folder-panel')
const { AiProfilePanel } = await import('@widgets/rbms/ai/ai-profile-panel')
const { AiRecommendPanel } = await import('@widgets/rbms/ai/ai-recommend-panel')
const { AiReportPanel } = await import('@widgets/rbms/ai/ai-report-panel')
const { AiWeeklyPanel } = await import('@widgets/rbms/ai/ai-weekly-panel')

const { profile: profileText, interpret, goalForm } = ko.pages.ai
const getInterpretButton = () => screen.findByRole<HTMLButtonElement>('button', { name: interpret.generate })

afterEach(() => {
    mock.restore()
})

describe('약점 프로필', () => {
    test('분석된 판이 없으면 빈 안내만 보인다', async () => {
        const { window } = createProfile()
        answerAi({ 'GET /profile': () => createProfile({ window: { ...window, plays: 0 }, notice: { need: 'traced_plays' } }) })
        renderScreen(<AiProfilePanel />)

        expect(await screen.findByText(profileText.emptyTitle)).toBeTruthy()
        expect(screen.queryByRole('img') === null).toBe(true)
    })

    test('밀도 한계의 그림은 한계를 문장으로 말하고, 표본이 모자란 조합은 읽지 않는다', async () => {
        answerAi({ 'GET /profile': () => createProfile() })
        renderScreen(<AiProfilePanel />)

        expect((await screen.findByRole('img')).getAttribute('aria-label')).toBe(
            '밀도별 EX 비율 그래프. 편안한 밀도 10 NPS, EX 한계 16 NPS, BP 한계 16 NPS, 친 가장 높은 밀도 16 NPS.',
        )
        const grid = screen.getByRole('table', { name: profileText.comboCaption })
        expect(grid.textContent).toContain('트릴 + 계단: -8.0%p, 근거 충분')
        expect(grid.textContent).not.toContain('2키 동시치기 + 고밀도:')
        expect(screen.getByRole('list', { name: profileText.handsLabel }).firstElementChild?.textContent).toContain('왼손')
        expect(screen.getByRole('region', { name: profileText.bpContextLabel }).textContent).toContain('×2.40')
    })

    test('약점마다 만들 수 있는 것만 링크로 잇는다', async () => {
        answerAi({ 'GET /profile': () => createProfile() })
        renderScreen(<AiProfilePanel />)

        expect((await screen.findByRole('link', { name: '트릴 연습 폴더 만들기' })).getAttribute('href')).toBe('/ai?tab=recommend&focus=tag%3Atrill')
        expect(screen.getByRole('link', { name: '트릴 훈련곡 만들기' }).getAttribute('href')).toBe('/ai?tab=training&focus=tag%3Atrill')
        expect(screen.queryByRole('link', { name: '스크래치 레인 훈련곡 만들기' }) === null).toBe(true)
    })

    test('읽지 못하면 빈 안내가 아니라 실패를 보인다', async () => {
        answerAi({ 'GET /profile': () => failWith(500, 'INTERNAL_ERROR') })
        renderScreen(<AiProfilePanel />)

        expect(await screen.findByText(profileText.loadError)).toBeTruthy()
        expect(screen.queryByText(profileText.emptyTitle) === null).toBe(true)
    })
})

describe('추천', () => {
    test('열 때는 AI 를 부르지 않고, 누르면 한 번 불러 고른 순서와 이유로 바꾼다', async () => {
        const calls = answerAi({
            'GET /recommend': () => createRecommend(),
            'POST /recommend': () => createAnswer(RECOMMEND_OUTPUT),
            'GET /usage': () => USAGE,
        })
        renderScreen(<AiRecommendPanel />)
        expect((await screen.findByRole('list', { name: ko.ai.recommend.candidatesLabel })).textContent).toContain('Alpha')
        expect(listChanges(calls)).toEqual([])

        fireEvent.click(await getInterpretButton())
        const picks = await screen.findByRole('list', { name: ko.ai.recommend.picksLabel })
        expect(picks.textContent).toContain('트릴이 많은 곡부터')
        expect(picks.textContent).not.toContain('Alpha')
        expect(screen.queryByRole('list', { name: ko.ai.recommend.candidatesLabel }) === null).toBe(true)
        expect(listChanges(calls)).toEqual([{ method: 'POST', path: '/recommend', body: { table: 'insane1' } }])
    })

    test('자료가 모자라면 이유를 보이고 버튼을 막는다', async () => {
        answerAi({ 'GET /recommend': () => createRecommend({ notice: { need: 'table_records' } }) })
        renderScreen(<AiRecommendPanel />)

        expect((await getInterpretButton()).disabled).toBe(true)
        expect(screen.getByText(new RegExp(ko.pages.ai.dataNeed.table_records))).toBeTruthy()
    })
})

describe('연습 폴더', () => {
    const { practiceFolder } = ko.ai

    test('미리보기만으로는 만들지 않고, 확인하면 본 순서대로 만들어 폴더로 잇는다', async () => {
        const calls = answerAi({
            'GET /practice-folder': () => createPracticeFolder(),
            'POST /practice-folder/preview': () => createAnswer(PRACTICE_OUTPUT),
            'POST /practice-folder': () => ({ outcome: 'created', folder_id: 'uf_1', name: 'AI 연습 · 트릴', item_count: 1 }),
            'GET /usage': () => USAGE,
        })
        renderScreen(<AiPracticeFolderPanel initialFocusKey={null} />)
        fireEvent.click(await getInterpretButton())
        fireEvent.click(await screen.findByRole('button', { name: practiceFolder.create }))

        expect((await screen.findByRole('link', { name: practiceFolder.openFolder })).getAttribute('href')).toBe('/folders/uf_1')
        expect(listChanges(calls)).toEqual([
            { method: 'POST', path: '/practice-folder/preview', body: { source: 'recommend' } },
            { method: 'POST', path: '/practice-folder', body: { source: 'recommend', ...PRACTICE_OUTPUT } },
        ])
    })

    test('출처를 바꾸면 앞의 미리보기를 지운다', async () => {
        answerAi({
            'GET /practice-folder': () => createPracticeFolder(),
            'POST /practice-folder/preview': () => createAnswer(PRACTICE_OUTPUT),
            'GET /usage': () => USAGE,
        })
        renderScreen(<AiPracticeFolderPanel initialFocusKey={null} />)
        fireEvent.click(await getInterpretButton())
        await screen.findByRole('button', { name: practiceFolder.create })
        fireEvent.change(screen.getByLabelText(practiceFolder.sourceLabel), { target: { value: 'tag' } })

        await getInterpretButton()
        expect(screen.queryByRole('button', { name: practiceFolder.create }) === null).toBe(true)
    })

    test.each([
        [{ need: 'chart_patterns' }, ko.pages.ai.dataNeed.chart_patterns],
        [{ reason: 'not_enough_data' }, ko.pages.ai.dataNeed.fallback],
    ])('자료가 모자란 실패(%o)는 조회 실패로 보이지 않는다', async (details, message) => {
        answerAi({ 'GET /practice-folder': () => failWith(422, 'AI_NOT_ENOUGH_DATA', details) })
        renderScreen(<AiPracticeFolderPanel initialFocusKey={null} />)

        expect(await screen.findByText(new RegExp(message))).toBeTruthy()
        expect(screen.queryByText(practiceFolder.loadError) === null).toBe(true)
    })
})

describe('목표', () => {
    const GOAL_ROUTES = {
        'GET /goals': () => GOALS,
        'GET /recommend': () => createRecommend(),
        'GET /profile': () => createProfile(),
        'POST /goals': () => GOALS[0],
        'GET /goals/goal_1/plan': () => createGoalPlan(),
        'POST /practice-folder': () => ({ outcome: 'created', folder_id: 'uf_1', name: '목표', item_count: 1 }),
    }
    const pickKind = async (kind: string) => fireEvent.change(await screen.findByLabelText(goalForm.kind), { target: { value: kind } })
    const getSubmitButton = () => screen.getByRole<HTMLButtonElement>('button', { name: goalForm.submit })

    test('약점 목표는 %p 를 비율로 바꿔 보내고 범위 밖은 막는다', async () => {
        const calls = answerAi(GOAL_ROUTES)
        renderScreen(<AiGoalPanel />)
        await pickKind('weakness_residual')
        const target = await screen.findByLabelText('목표 잔차(%p, -20~5)')
        fireEvent.change(target, { target: { value: '6' } })
        expect(getSubmitButton().disabled).toBe(true)
        fireEvent.change(target, { target: { value: '-1.5' } })
        fireEvent.click(getSubmitButton())

        await waitFor(() =>
            expect(listChanges(calls)).toEqual([
                { method: 'POST', path: '/goals', body: { kind: 'weakness_residual', table: 'insane1', key: 'tag:trill', target_residual: -0.015 } },
            ]),
        )
    })

    test('약점을 읽지 못한 것을 약점이 없다고 하지 않는다', async () => {
        answerAi({ ...GOAL_ROUTES, 'GET /profile': () => failWith(500, 'INTERNAL_ERROR') })
        renderScreen(<AiGoalPanel />)
        await pickKind('weakness_residual')

        expect(await screen.findByText(profileText.loadError)).toBeTruthy()
        expect(screen.queryByText(goalForm.noWeaknessKeys) === null).toBe(true)
        expect(getSubmitButton().disabled).toBe(true)
    })

    test('띄어쓰기 없는 긴 목표 이름은 좁은 화면에서 줄을 바꾼다', async () => {
        answerAi(GOAL_ROUTES)
        renderScreen(<AiGoalPanel />)
        const [{ progress }] = GOALS

        expect((await screen.findByText(progress?.label ?? '')).className.split(' ')).toEqual(expect.arrayContaining(['min-w-0', 'wrap-anywhere']))
    })

    test('띄어쓰기 없는 긴 계획의 초점은 좁은 화면에서 줄을 바꾼다', async () => {
        answerAi(GOAL_ROUTES)
        renderScreen(<AiGoalPanel />)
        const [firstGoal] = within(await screen.findByRole('list', { name: ko.ai.goal.listLabel })).getAllByRole('listitem')
        fireEvent.click(within(firstGoal).getByRole('button', { name: ko.ai.goal.openPlan }))

        expect((await screen.findByText(/트릴 익히기/)).className.split(' ')).toEqual(expect.arrayContaining(['min-w-0', 'wrap-anywhere']))
    })

    test('계획의 한 주를 연습 폴더로 만든다', async () => {
        const calls = answerAi(GOAL_ROUTES)
        renderScreen(<AiGoalPanel />)
        const [firstGoal] = within(await screen.findByRole('list', { name: ko.ai.goal.listLabel })).getAllByRole('listitem')
        fireEvent.click(within(firstGoal).getByRole('button', { name: ko.ai.goal.openPlan }))
        fireEvent.click(await screen.findByRole('button', { name: ko.ai.goalPlan.createFolder }))

        await waitFor(() =>
            expect(listChanges(calls)[0]?.body).toEqual({
                source: 'goal',
                goal_id: 'goal_1',
                name_suffix: '목표 1주차',
                description: '트릴 익히기',
                items: [{ md5: 'a'.repeat(32), memo: '' }],
            }),
        )
    })

    test('긴 계획의 문장은 폴더 설명의 한도인 255자로 줄여 보낸다', async () => {
        const steps = [{ week_index: 1, focus: `${'😀'.repeat(254)}가나다`, chart_md5s: ['a'.repeat(32)], check_key: 'level.12' }]
        const plan = createGoalPlan({ ai: createAnswer({ summary: '한 주면 됩니다.', steps }) })
        const calls = answerAi({ ...GOAL_ROUTES, 'GET /goals/goal_1/plan': () => plan })
        renderScreen(<AiGoalPanel />)
        const [firstGoal] = within(await screen.findByRole('list', { name: ko.ai.goal.listLabel })).getAllByRole('listitem')
        fireEvent.click(within(firstGoal).getByRole('button', { name: ko.ai.goal.openPlan }))
        fireEvent.click(await screen.findByRole('button', { name: ko.ai.goalPlan.createFolder }))

        await waitFor(() => expect(listChanges(calls)[0]?.body).toMatchObject({ description: `${'😀'.repeat(254)}가` }))
    })
})

test('주간 요약은 진행 중인 주의 다음으로 갈 수 없고, 지난주는 그 월요일을 묻는다', async () => {
    const calls = answerAi({ 'GET /weekly': () => createWeekly() })
    renderScreen(<AiWeeklyPanel />)
    expect((await screen.findByRole<HTMLButtonElement>('button', { name: ko.ai.weekly.nextWeek })).disabled).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: ko.ai.weekly.previousWeek }))

    await waitFor(() => expect(calls.at(-1)?.path).toBe('/api/fe/me/ai/weekly?week=2026-10-12'))
})

test('리포트는 근거로 삼은 약점과 AI 의 해석을 보인다', async () => {
    answerAi({ 'GET /report': () => createReport({ ai: createAnswer(REPORT_OUTPUT) }), 'GET /profile': () => createProfile() })
    renderScreen(<AiReportPanel />)

    const weaknesses = await screen.findByRole('list', { name: ko.ai.report.profileKeysLabel })
    expect(within(weaknesses).getAllByRole('listitem')).toHaveLength(1)
    expect(screen.getByRole('list', { name: ko.ai.report.practiceLabel }).textContent).toBe('트릴 곡을 하루 세 판')
    expect(screen.getByRole('list', { name: ko.ai.report.weaknesses }).textContent).toContain('트릴에서 EX 를 가장 많이 잃습니다.')
    const [{ title }] = REPORT_OUTPUT.weaknesses
    expect(
        within(screen.getByRole('list', { name: ko.ai.report.weaknesses }))
            .getByText(title)
            .className.split(' '),
    ).toEqual(expect.arrayContaining(['min-w-0', 'wrap-anywhere']))
})

test('판정 습관은 GREEN 의 추정과 오프셋의 방향을 적는다', async () => {
    answerAi({ 'GET /judge-habit': () => createJudgeHabit({ ai: createAnswer(JUDGE_HABIT_OUTPUT) }) })
    renderScreen(<AiJudgeHabitPanel />)

    const { plays, trace_timing } = createJudgeHabit()
    const intro = await screen.findByText((text) => text.includes(String(plays)) && text.includes(String(trace_timing.plays)) && text.endsWith('.'))
    expect(intro.className).not.toContain('break-keep')
    const green = (await screen.findByRole('region', { name: ko.ai.judgeHabit.greenLabel })).textContent
    expect(green).toContain('GREEN 300 (500 ms) 추정')
    expect(green).not.toContain('GREEN 301 (502 ms) 추정')
    expect(screen.getByRole('region', { name: ko.ai.judgeHabit.offsetLabel }).textContent).toContain(
        `제안: ${ko.pages.ai.offsetDirection.later} (JUDGE OFFSET -4 ms)`,
    )
    expect(screen.getByText(/녹색 숫자\(그대로\)/)).toBeTruthy()
})

test('게이지 조언은 실패한 판을 살렸을 게이지와 옵션을 보인다', async () => {
    answerAi({ 'GET /gauge-advice': () => createGaugeAdvice({ ai: createAnswer(GAUGE_ADVICE_OUTPUT) }) })
    renderScreen(<AiGaugeAdvicePanel />)

    expect((await screen.findByRole('list', { name: ko.ai.gaugeAdvice.rescuesLabel })).textContent).toBe('★12 · HARD 실패 8판 → NORMAL 5판 통과')
    expect(screen.getByRole('list', { name: ko.ai.gaugeAdvice.optionsLabel }).textContent).toBe('RANDOM 12판 · EX 84.0% · 연타 -3.0%p')
    expect(within(screen.getByRole('list', { name: ko.ai.gaugeAdvice.adviceLabel })).getAllByRole('listitem')).toHaveLength(2)
})
