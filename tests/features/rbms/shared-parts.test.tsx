import { expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import type { ComponentProps, FC } from 'react'
import type { AiWeakness } from '@entities/rbms/ai-profile/ai-profile.schema'
import ko from '@shared/rbms/messages/ko.json'
import { Section } from '@shared/ui/section'
import { mockNextIntl } from '@tests/support/next-intl'

const LinkStub: FC<ComponentProps<'a'>> = (props) => <a {...props} />

mockNextIntl(ko)
mock.module('@shared/i18n/navigation', () => ({ Link: LinkStub }))

const { AiDataNotice } = await import('@features/rbms/ai-data-notice/ai-data-notice')
const { AiUsageMeter } = await import('@features/rbms/ai-usage/ai-usage-meter')
const { AiWeaknessList } = await import('@features/rbms/ai-weakness/ai-weakness-list')
const { DanBadgeList } = await import('@features/rbms/dan/dan-badge-list')
const { usePageNavLabels } = await import('@features/rbms/page-nav/use-page-nav-labels')
const { PlayDayChart } = await import('@features/rbms/play-days/play-day-chart')
const { SectionFootnote } = await import('@features/rbms/section-footnote/section-footnote')
const { ScratchAutoToggle } = await import('@features/rbms/scratch-auto/scratch-auto-toggle')

const WEAKNESS: AiWeakness = {
    key: 'tag:jack',
    kind: 'tag',
    label_tags: ['jack'],
    severity: 1,
    unit: 'ex_residual',
    value: -0.031,
    evidence: 'strong',
    sample_level: 'high',
    notes: 1234,
    charts: 12,
    plays: 34,
    trend_delta: null,
    selectable_for_folder: true,
    training_kinds: [],
}

test('SCRATCH AUTO 는 이름을 눌러도 바뀐다', () => {
    const handleChange = mock()
    render(<ScratchAutoToggle isIncluded onIncludedChange={handleChange} />)
    fireEvent.click(screen.getByText(ko.pages.scratchAuto.toggle))

    expect(handleChange).toHaveBeenCalledWith(false)
})

test('보일 단위가 없으면 아무것도 그리지 않는다', () => {
    const { container } = render(<DanBadgeList dans={[]} />)

    expect(container.childElementCount).toBe(0)
})

test('단위의 이름은 자리가 모자라면 잘리지 않고 줄을 바꾼다', () => {
    render(<DanBadgeList dans={[{ system: 'genoside2018_sp', name: 'GENOSIDE 2018 SP', label: '二段', assisted: false }]} />)
    const { classList } = screen.getByText('GENOSIDE 2018 SP 二段')

    expect(classList.contains('whitespace-normal')).toBe(true)
    expect(classList.contains('whitespace-nowrap')).toBe(false)
    expect(classList.contains('h-5')).toBe(false)
})

test('어시스트로 얻은 단위는 설명을 단다', () => {
    render(<DanBadgeList dans={[{ system: 'stella', name: 'Stella', label: 'A-st3', assisted: true }]} />)

    expect(screen.getByRole('list', { name: ko.pages.dan.displayed })).toBeTruthy()
    expect(screen.getByText('Stella A-st3').title).toBe(ko.pages.dan.assisted)
})

test('친 날의 막대는 가장 많이 친 날에 견주고 아무리 짧아도 보인다', () => {
    const days = [0, 1, 1000].map((playMs, index) => ({ date: `2026-01-0${index + 1}`, playMs, label: `${index}일` }))
    render(<PlayDayChart days={days} listLabel='사흘' />)

    expect(screen.getAllByRole('img').map(({ style }) => style.height)).toEqual(['0px', '2%', '100%'])
})

test('사용량은 한도에 닿으면 색이 바뀌고 한도가 없으면 막대가 없다', () => {
    const { container, rerender } = render(<AiUsageMeter label='토큰' used={50} limit={50} unit='개' />)
    expect(screen.getByRole('progressbar', { name: '토큰 사용률' })).toBeTruthy()
    expect(container.innerHTML).toContain('bg-warning')

    rerender(<AiUsageMeter label='토큰' used={1200} limit={null} unit='개' />)
    expect(screen.queryByRole('progressbar')).toBeNull()
    expect(screen.getByText('1,200 개 · 제한 없음')).toBeTruthy()
})

test('모르는 이유에도 안내를 보인다', () => {
    render(<AiDataNotice need='something-new' />)

    expect(screen.getByRole('status').textContent).toContain(ko.pages.ai.dataNeed.fallback)
})

test('약점의 링크는 만들 수 있는 것만 보인다', () => {
    render(<AiWeaknessList label='약점' items={[WEAKNESS]} getFolderHref={(key) => `/ai?focus=${key}`} getTrainingHref={() => '/ai'} />)

    expect(screen.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual(['/ai?focus=tag:jack'])
    expect(screen.getByText('-3.1%p')).toBeTruthy()
})

test('밀도 한계의 변화는 부호를 붙여 소수 한 자리로 적는다', () => {
    render(<AiWeaknessList label='약점' items={[{ ...WEAKNESS, key: 'density:limit', unit: 'nps', value: 14.5, trend_delta: 0.1 + 0.2 }]} />)

    expect(screen.getByText('최근 30일 +0.3 NPS')).toBeTruthy()
})

test('구역의 설명은 본문 다음에 온다', () => {
    render(
        <Section title='코스' foot={<SectionFootnote>설명</SectionFootnote>}>
            본문
        </Section>,
    )
    const region = screen.getByRole('region', { name: '코스' })

    expect(region.lastElementChild).toBe(screen.getByText('설명'))
    expect(region.textContent).toBe('코스본문설명')
    expect(screen.getByText('설명').className).toContain('[[data-slot=section]+&]:border-t-0')
})

test('쪽 번호의 이름은 PageNav 가 번호를 넣을 수 있게 넘긴다', () => {
    expect(usePageNavLabels().page).toBe('{page}페이지')
})
