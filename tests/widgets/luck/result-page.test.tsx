import { afterEach, beforeEach, expect, test } from 'bun:test'
import { fireEvent, render, screen, within } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { NumberSelectionProvider } from '@features/luck/number-selection/number-selection-provider'
import { DEFAULT_SITE_THEME } from '@shared/constants/site-theme'
import { SiteProviders } from '@shared/providers/site-providers.client'
import { createLottoResult } from '@tests/support/luck/create-lotto-result'
import { recordLinkProps } from '@tests/support/luck/record-link-props'
import { ResultPage } from '@widgets/luck/result-page/result-page'

const result = createLottoResult()
const recentResults = [result, createLottoResult({ id: 2, episodeId: 1209, num1: 2 })]

const renderPage = (props: Partial<ComponentProps<typeof ResultPage>> = {}) =>
    render(
        <SiteProviders theme={DEFAULT_SITE_THEME} hasTooltip>
            <NumberSelectionProvider>
                <ResultPage result={result} recentResults={recentResults} latestEpisode={1210} {...props} />
            </NumberSelectionProvider>
        </SiteProviders>,
    )

const getWinningButton = (name: string) => within(screen.getByRole('list', { name: '당첨번호' })).getByRole('button', { name })
const getSlipButton = (name: string) => within(screen.getByRole('list', { name: '번호판 1부터 45' })).getByRole('button', { name })

beforeEach(() => recordLinkProps.mockClear())
afterEach(() => localStorage.clear())

test('제목 하나와 옛 주소의 두 구역이 있고 모든 링크가 미리 받지 않는다', () => {
    const { container } = renderPage()

    expect(screen.getAllByRole('heading', { level: 1 }).map(({ textContent }) => textContent)).toEqual(['제 1210회 당첨번호'])
    expect(screen.getByText('2026.02.07 추첨')).toBeDefined()
    expect(container.querySelector('#recent')).not.toBeNull()
    expect(container.querySelector('#frequency')).not.toBeNull()
    expect(screen.getByRole('link', { name: '제 1209회' }).getAttribute('href')).toBe('/episode/1209')
    expect(recordLinkProps.mock.calls.length).toBeGreaterThan(0)
    expect(recordLinkProps.mock.calls.every(([props]) => props.prefetch === false)).toBe(true)
})

test('당첨번호를 누르면 번호판도 켜지고, 내 번호 모드에서는 표식이 사라졌다가 누르면 돌아온다', () => {
    renderPage()

    fireEvent.click(getWinningButton('7번'))
    expect(getWinningButton('7번').getAttribute('aria-pressed')).toBe('true')
    expect(getSlipButton('7번, 당첨번호').getAttribute('aria-pressed')).toBe('true')

    fireEvent.click(screen.getByRole('radio', { name: '내 번호' }))
    expect(getWinningButton('7번').getAttribute('aria-pressed')).toBe('false')

    fireEvent.click(getWinningButton('9번'))
    expect(getSlipButton('9번, 당첨번호').getAttribute('aria-pressed')).toBe('true')
})

test('고른 방법이 모두 없으면 그 구역을 두지 않고 당첨금이 전체 폭을 쓴다', () => {
    renderPage({ result: createLottoResult({ winType1: null, winType2: null, winType3: null }) })

    expect(screen.queryByRole('region', { name: '1등이 고른 방법' })).toBeNull()
    expect(screen.getByRole('region', { name: '등위별 당첨금' }).parentElement?.className).not.toContain('lg:grid-cols')
})

test('당첨금 표는 1024px 부터 옆 구역과 폭을 나눈다', () => {
    renderPage()
    const { classList } = screen.getByRole('region', { name: '등위별 당첨금' }).parentElement ?? document.body

    expect([...classList].filter((name) => name.includes(':grid-cols'))).toEqual(['lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]'])
})
