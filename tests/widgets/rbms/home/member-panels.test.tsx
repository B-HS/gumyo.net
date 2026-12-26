import { describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { fireEvent, render, screen, within } from '@testing-library/react'
import type { ComponentProps, FC, ReactNode } from 'react'
import { aiGaugeAdviceQueryOptions } from '@entities/rbms/ai-gauge-advice/ai-gauge-advice.query-options'
import { aiGoalsQueryOptions } from '@entities/rbms/ai-goal/ai-goal.query-options'
import { aiJudgeHabitQueryOptions } from '@entities/rbms/ai-judge-habit/ai-judge-habit.query-options'
import { aiProfileQueryOptions } from '@entities/rbms/ai-profile/ai-profile.query-options'
import { aiRecommendQueryOptions } from '@entities/rbms/ai-recommend/ai-recommend.query-options'
import { aiTrainingChartsQueryOptions } from '@entities/rbms/ai-training/ai-training.query-options'
import { aiWeeklyQueryOptions } from '@entities/rbms/ai-weekly/ai-weekly.query-options'
import { aiCredentialsQueryOptions, aiUsageQueryOptions } from '@entities/rbms/ai/ai.query-options'
import { myDansQueryOptions } from '@entities/rbms/dan/dan.query-options'
import {
    dashboardCalendarQueryOptions,
    dashboardCoursesQueryOptions,
    dashboardOverviewQueryOptions,
    dashboardReplaysQueryOptions,
    dashboardRivalsQueryOptions,
    dashboardTableProgressQueryOptions,
} from '@entities/rbms/dashboard/dashboard.query-options'
import { DASHBOARD_CALENDAR_DAYS, DASHBOARD_REPLAYS_LIMIT, DASHBOARD_RIVALS_LIMIT } from '@entities/rbms/dashboard/dashboard.schema'
import { foldersQueryOptions } from '@entities/rbms/folder/folder.query-options'
import { playerPlayDaysQueryOptions, playerQueryOptions, playerStatsQueryOptions } from '@entities/rbms/player/player.query-options'
import ko from '@shared/rbms/messages/ko.json'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { mockNextIntl } from '@tests/support/next-intl'
import * as fixture from '@tests/support/rbms/dashboard-fixture'

const LinkStub: FC<ComponentProps<'a'>> = (props) => <a {...props} />

mockNextIntl(ko)
mock.module('@shared/i18n/navigation', () => ({ Link: LinkStub }))

const { MemberAiStatusPanel } = await import('@widgets/rbms/home/member-ai-status-panel')
const { MemberCalendarPanel } = await import('@widgets/rbms/home/member-calendar-panel')
const { MemberDanCoursePanel } = await import('@widgets/rbms/home/member-dan-course-panel')
const { MemberFolderReplayPanel } = await import('@widgets/rbms/home/member-folder-replay-panel')
const { MemberGoalPanel } = await import('@widgets/rbms/home/member-goal-panel')
const { MemberLampPanel } = await import('@widgets/rbms/home/member-lamp-panel')
const { MemberProfilePanel } = await import('@widgets/rbms/home/member-profile-panel')
const { MemberRivalPanel } = await import('@widgets/rbms/home/member-rival-panel')
const { MemberSummaryPanel } = await import('@widgets/rbms/home/member-summary-panel')
const { MemberTableProgressPanel } = await import('@widgets/rbms/home/member-table-progress-panel')
const { MemberTrainingPanel } = await import('@widgets/rbms/home/member-training-panel')
const { MemberWeaknessPanel } = await import('@widgets/rbms/home/member-weakness-panel')
const { MemberWeekPanel } = await import('@widgets/rbms/home/member-week-panel')

const { LOGIN_ID } = fixture
const { dashboard } = ko.pages

const open = (ui: ReactNode, seed: (queryClient: QueryClient) => void) => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { enabled: false, staleTime: Infinity } } })
    seed(queryClient)
    return render(ui, { wrapper: createQueryWrapper(queryClient) })
}
const readRows = (name: string) => [...screen.getByRole('list', { name }).querySelectorAll(':scope > li')].map(({ textContent }) => textContent)
const readHref = (name: string) => screen.getByRole('link', { name }).getAttribute('href')

test('내 정보는 이름, 단위, 순위와 내 페이지의 링크를 보인다', () => {
    open(<MemberProfilePanel loginId={LOGIN_ID} />, (client) => {
        client.setQueryData(playerQueryOptions(LOGIN_ID).queryKey, fixture.profile)
        client.setQueryData(dashboardOverviewQueryOptions().queryKey, fixture.overview)
    })

    expect(screen.getByText('@alice')).toBeTruthy()
    expect(screen.getByText('Stella st3')).toBeTruthy()
    expect(screen.getByText('3위 / 120명')).toBeTruthy()
    expect(readHref(dashboard.profile.myPage)).toBe('/players/alice')
    expect(readHref(dashboard.profile.settings)).toBe('/settings')
})

test('요약은 수 여덟 개와 설명을 보이고 친 판이 없으면 안내한다', () => {
    const view = open(<MemberSummaryPanel />, (client) => client.setQueryData(dashboardOverviewQueryOptions().queryKey, fixture.overview))
    expect(view.container.querySelectorAll('dt')).toHaveLength(8)
    expect(screen.getByText('클리어 비율 75.00%')).toBeTruthy()
    expect(screen.getByText('2:00')).toBeTruthy()
    view.unmount()

    open(<MemberSummaryPanel />, (client) =>
        client.setQueryData(dashboardOverviewQueryOptions().queryKey, { ...fixture.overview, tiles: { ...fixture.overview.tiles, total_plays: 0 } }),
    )
    expect(readHref(dashboard.summary.guideButton)).toBe('/guide')
})

test('램프 현황은 NO PLAY 를 빼고 DJ 등급의 막대를 그린다', () => {
    open(<MemberLampPanel loginId={LOGIN_ID} />, (client) => {
        client.setQueryData(playerStatsQueryOptions(LOGIN_ID).queryKey, fixture.stats)
        client.setQueryData(dashboardOverviewQueryOptions().queryKey, fixture.overview)
    })

    expect(screen.queryByText('NO PLAY')).toBeNull()
    expect(screen.getByText('HARD')).toBeTruthy()
    expect(screen.getByText('SCRATCH AUTO 기록 7곡 포함')).toBeTruthy()
    expect(screen.getByRole('img', { name: 'MAX 9' }).style.height).toBe('100%')
})

test('표별 진행은 고른 표를 읽는다', () => {
    open(<MemberTableProgressPanel />, (client) => {
        client.setQueryData(dashboardTableProgressQueryOptions('insane1').queryKey, fixture.tableProgress)
        client.setQueryData(dashboardTableProgressQueryOptions('stella-st').queryKey, { ...fixture.tableProgress, symbol: 'st' })
    })
    expect(readRows(dashboard.tableProgress.levelsLabel)).toEqual(['★16/106'])

    fireEvent.click(screen.getByText(dashboard.tableProgress.tables.stellaSt))
    expect(readRows(dashboard.tableProgress.levelsLabel)).toEqual(['st16/106'])
})

test('달력은 첫날을 자기 요일의 줄에서 시작한다', () => {
    open(<MemberCalendarPanel loginId={LOGIN_ID} />, (client) => {
        client.setQueryData(dashboardCalendarQueryOptions(DASHBOARD_CALENDAR_DAYS).queryKey, fixture.calendar)
        client.setQueryData(playerPlayDaysQueryOptions(LOGIN_ID).queryKey, fixture.playDays)
    })
    const cells = screen.getByRole('img', { name: /플레이 달력/ }).children

    expect(cells).toHaveLength(182)
    expect((cells[0] as HTMLElement).style.gridRowStart).toBe('3')
    expect(cells[1]?.getAttribute('title')).toBe('2026-05-07 · 1판')
    expect(screen.getByText('최근 30일 합계 7:15')).toBeTruthy()
})

test('단위와 코스는 얻지 못한 체계와 최근 코스까지 보인다', () => {
    open(<MemberDanCoursePanel />, (client) => {
        client.setQueryData(myDansQueryOptions().queryKey, fixture.myDans)
        client.setQueryData(dashboardCoursesQueryOptions().queryKey, fixture.courses)
    })

    expect(screen.getByText('Satellite · 취득한 단위 없음')).toBeTruthy()
    expect(screen.getByRole('img', { name: 'Stella: 클리어 4, 플레이 6, 전체 10' })).toBeTruthy()
    expect(
        within(screen.getByRole('list', { name: dashboard.danCourse.recentLabel }))
            .getByRole('link')
            .getAttribute('href'),
    ).toBe(`/courses/${'c'.repeat(64)}`)
})

describe('약점', () => {
    const openWeakness = (profile: typeof fixture.aiProfile) =>
        open(<MemberWeaknessPanel />, (client) => client.setQueryData(aiProfileQueryOptions().queryKey, profile))

    test('셋까지 보이고 만들 수 있는 것에만 훈련곡의 링크를 단다', () => {
        openWeakness(fixture.aiProfile)

        expect(readRows(dashboard.weakness.listLabel)).toHaveLength(3)
        expect(readHref('트릴 훈련곡 만들기')).toBe('/ai?tab=training&focus=tag%3Atrill')
        expect(screen.getAllByRole('link', { name: /훈련곡 만들기$/ })).toHaveLength(2)
        expect(screen.getByRole('img').querySelectorAll('circle')).toHaveLength(4)
        expect(screen.getByText('편안한 밀도 10 NPS · EX 한계 16 NPS')).toBeTruthy()
    })

    test('분석한 판이 없는 것과 약점이 없는 것을 나눠 알린다', () => {
        const view = openWeakness({ ...fixture.aiProfile, window: { ...fixture.aiProfile.window, plays: 0 } })
        expect(screen.getByText(dashboard.weakness.empty)).toBeTruthy()
        view.unmount()

        openWeakness({
            ...fixture.aiProfile,
            weaknesses: [],
            density: { ...fixture.aiProfile.density, curve: [] },
            notice: { need: 'traced_plays' },
        })
        expect(screen.getByText(dashboard.weakness.noWeakness)).toBeTruthy()
        expect(screen.getByText(ko.pages.ai.profile.densityInsufficient)).toBeTruthy()
        expect(screen.getByRole('status').textContent).toContain(ko.pages.ai.dataNeed.traced_plays)
    })
})

test('훈련곡은 다섯까지 약점, 판 수, 가장 좋은 EX 와 함께 보인다', () => {
    open(<MemberTrainingPanel />, (client) => client.setQueryData(aiTrainingChartsQueryOptions().queryKey, fixture.trainingCharts))
    const rows = readRows(dashboard.training.listLabel)

    expect(rows).toHaveLength(5)
    expect(rows[0]).toBe('Training 1트릴, 1번 레인3판 · 87.7%')
    expect(screen.getByText('7/20곡')).toBeTruthy()
    expect(readHref('Training 1')).toBe(`/ai/training/${fixture.createTrainingChart(1).id}`)
})

test('이번 주는 앞 주와 견주고 다음 도전 곡을 셋까지 보인다', () => {
    open(<MemberWeekPanel />, (client) => {
        client.setQueryData(aiWeeklyQueryOptions().queryKey, fixture.weekly)
        client.setQueryData(aiRecommendQueryOptions().queryKey, fixture.recommend)
    })

    expect(['앞 주 대비 +6', '앞 주 대비 -1', '앞 주 대비 0', '앞 주 대비 +2'].every((text) => screen.queryByText(text) !== null)).toBe(true)
    expect(readRows(dashboard.week.challengeLabel)).toEqual([
        '★12 Challenge a실패한 곡FAILED',
        '★12 Challenge b안 친 곡FAILED',
        '★12 Challenge c램프 올리기FAILED',
    ])
})

test('목표는 다섯까지 진행을 보이고 나머지는 수로 적는다', () => {
    const [first, ...rest] = fixture.goals
    open(<MemberGoalPanel />, (client) =>
        client.setQueryData(aiGoalsQueryOptions().queryKey, [first, { ...rest[0], progress: null }, ...rest.slice(1)] as typeof fixture.goals),
    )
    const rows = readRows(dashboard.goal.listLabel)

    expect(rows).toHaveLength(5)
    expect(rows[0]).toContain(dashboard.goal.done)
    expect(rows[1]).toBe(ko.pages.ai.goalForm.goalKind.clear_all_level)
    expect(screen.getByRole('progressbar', { name: 'Goal 4 진행률' }).getAttribute('aria-valuenow')).toBe('20')
    expect(screen.getByText('그 밖에 2개')).toBeTruthy()
})

test('라이벌은 승무패, 넘긴 곡, 최근 플레이를 보이고 넘긴 곡이 없으면 그 칸을 뺀다', () => {
    const { queryKey } = dashboardRivalsQueryOptions(DASHBOARD_RIVALS_LIMIT)
    const view = open(<MemberRivalPanel />, (client) => client.setQueryData(queryKey, fixture.rivals))
    expect(screen.getByRole('img', { name: 'Bob: 공통 10곡 중 6승 1무 3패' })).toBeTruthy()
    expect(screen.getByText(dashboard.rival.noCommon)).toBeTruthy()
    expect(readRows(dashboard.rival.overtakeLabel)[0]).toContain('+121,512 대 1,500')
    expect(readRows(dashboard.rival.recentLabel)).toHaveLength(1)
    view.unmount()

    open(<MemberRivalPanel />, (client) => client.setQueryData(queryKey, { ...fixture.rivals, overtakes: [] }))
    expect(screen.queryByRole('heading', { name: dashboard.rival.overtakeTitle })).toBeNull()
})

test('폴더는 최근에 고친 다섯을, 리플레이는 이름 없는 것까지 보인다', () => {
    open(<MemberFolderReplayPanel />, (client) => {
        client.setQueryData(foldersQueryOptions().queryKey, [1, 2, 3, 4, 5, 6, 7].map(fixture.createFolder))
        client.setQueryData(dashboardReplaysQueryOptions(DASHBOARD_REPLAYS_LIMIT).queryKey, fixture.replays)
    })
    const folders = within(screen.getByRole('list', { name: dashboard.folderReplay.folderLabel })).getAllByRole('link')

    expect(folders.map(({ textContent }) => textContent)).toEqual(['Folder 7', 'Folder 6', 'Folder 5', 'Folder 4', 'Folder 3'])
    expect(readHref('Replay chart')).toBe('/replays/replay-1')
    expect(readHref(`${ko.pages.shared.untitled} aaaaaaaa…`)).toBe('/replays/replay-2')
})

describe('AI 현황', () => {
    const openStatus = (habit: typeof fixture.judgeHabit, advice: typeof fixture.gaugeAdvice, keys = fixture.credentials) =>
        open(<MemberAiStatusPanel />, (client) => {
            client.setQueryData(aiCredentialsQueryOptions().queryKey, keys)
            client.setQueryData(aiUsageQueryOptions().queryKey, fixture.usage)
            client.setQueryData(aiJudgeHabitQueryOptions().queryKey, habit)
            client.setQueryData(aiGaugeAdviceQueryOptions().queryKey, advice)
        })

    test('키, 사용량, 판정 습관, 판을 가장 많이 구한 게이지를 보인다', () => {
        openStatus(fixture.judgeHabit, fixture.gaugeAdvice)

        expect(screen.getByText('등록된 키: Anthropic (Claude)')).toBeTruthy()
        expect(screen.getByText('3 / 30 회')).toBeTruthy()
        expect(screen.getByText('FAST 55% · 평균 오차 -4.3 ms · 오프셋 제안: 노트가 늦게 보이도록 내리기 (+4.0 ms)')).toBeTruthy()
        expect(screen.getByText('실패한 판을 가장 많이 구한 게이지: EASY (4판)')).toBeTruthy()
    })

    test('키가 없거나 자료가 모자라면 그렇게 적는다', () => {
        openStatus({ ...fixture.judgeHabit, notice: { need: 'recent_plays' } }, { ...fixture.gaugeAdvice, rescues: [] }, [])

        expect(readHref(dashboard.aiStatus.keyRegister)).toBe('/settings?tab=ai')
        expect(screen.getByRole('status').textContent).toContain(ko.pages.ai.dataNeed.recent_plays)
        expect(screen.getByText(dashboard.aiStatus.gaugeNone)).toBeTruthy()
    })
})
