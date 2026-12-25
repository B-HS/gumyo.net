import { expect, mock, test } from 'bun:test'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { type FC, useState } from 'react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { type CheckerView, DEFAULT_CHECKER_FILTERS, DEFAULT_CHECKER_VIEW } from '@shared/iidx-rank/constants/checker'
import ko from '@shared/iidx-rank/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(ko)

const { CheckerToolbar } = await import('@widgets/iidx-rank/checker-toolbar/checker-toolbar')

const RESULT_COUNT = 12

const ToolbarCase: FC<{ initialView: Partial<CheckerView>; onOpenFilters?: () => void }> = ({ initialView, onOpenFilters = mock() }) => {
    const [view, setView] = useState<CheckerView>({ ...DEFAULT_CHECKER_VIEW, ...initialView })

    const updateView = (changes: Partial<CheckerView>) => setView((current) => ({ ...current, ...changes }))

    return (
        <TooltipProvider>
            <CheckerToolbar
                view={view}
                resultCount={RESULT_COUNT}
                onViewChange={updateView}
                onResetFilters={() => updateView(DEFAULT_CHECKER_FILTERS)}
                onOpenFilters={onOpenFilters}
                onOpenSettings={mock()}
            />
        </TooltipProvider>
    )
}

const getConditions = () => within(screen.getByRole('list', { name: ko.checker.conditionList })).getAllByRole('button')

test('적용한 필터의 수를 버튼 안과 읽는 이름에 넣고 조건을 하나씩 보인다', () => {
    const onOpenFilters = mock()
    render(<ToolbarCase initialView={{ search: ' 冥 ', difficulty: 'A', rank: 'none', isUnplayedOnly: true }} onOpenFilters={onOpenFilters} />)
    const filterButton = screen.getByRole('button', { name: '보면 필터 열기 (적용된 필터 4개)' })

    fireEvent.click(filterButton)

    expect(filterButton.textContent).toContain('4')
    expect(onOpenFilters).toHaveBeenCalledTimes(1)
    expect(getConditions().map((button) => button.getAttribute('aria-label'))).toEqual([
        '곡명 검색 冥 조건 빼기',
        '난이도 ANOTHER 조건 빼기',
        '랭크 미등록 조건 빼기',
        '미플레이만 보기 조건 빼기',
    ])
})

test('마지막 조건을 빼면 초점이 필터 버튼으로 간다', () => {
    render(<ToolbarCase initialView={{ version: 'tricoro' }} />)

    fireEvent.click(screen.getByRole('button', { name: '수록 버전 tricoro 조건 빼기' }))

    expect(screen.queryByRole('list', { name: ko.checker.conditionList }) === null).toBe(true)
    expect(document.activeElement?.getAttribute('aria-label')).toBe(ko.navigation.openFilters)
})

test('초기화하면 게이지는 남고 조건은 모두 사라진다', () => {
    render(<ToolbarCase initialView={{ mode: 'hard', search: 'a', rank: 'S+' }} />)

    fireEvent.click(screen.getByRole('button', { name: ko.checker.resetFilters }))

    expect(screen.queryByRole('list', { name: ko.checker.conditionList }) === null).toBe(true)
    expect(screen.getByRole('radio', { name: ko.checker.hardModeShort }).getAttribute('aria-checked')).toBe('true')
    expect(screen.getByRole('searchbox')).toHaveProperty('value', '')
})

test('결과 수를 알림 영역으로 만들지 않는다', () => {
    const { container } = render(<ToolbarCase initialView={{ search: 'a' }} />)

    expect(screen.getByText('12개의 보면')).toBeTruthy()
    expect(container.querySelectorAll('[aria-live], [role=status]')).toHaveLength(0)
})
