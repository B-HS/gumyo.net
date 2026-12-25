import { expect, test } from 'bun:test'
import { render } from '@testing-library/react'
import { LoadingRegion } from '@shared/ui/loading-region'
import { RefreshRegion } from '@shared/ui/refresh-region'

const LABEL = '목록을 불러오는 중'

test('처음 불러오는 구역은 이름이 있는 상태로 읽힌다', () => {
    const region = render(<LoadingRegion label={LABEL}>뼈대</LoadingRegion>).getByRole('status', { name: LABEL })

    expect(region.getAttribute('aria-busy')).toBe('true')
})

test('다시 불러오는 동안 이전 결과를 남기고 처리 중으로 알린다', () => {
    const { getByText, rerender } = render(<RefreshRegion isRefreshing>이전 목록</RefreshRegion>)
    expect(getByText('이전 목록').getAttribute('aria-busy')).toBe('true')

    rerender(<RefreshRegion isRefreshing={false}>새 목록</RefreshRegion>)
    expect(getByText('새 목록').getAttribute('aria-busy')).toBe('false')
})
