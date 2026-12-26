import { expect, test } from 'bun:test'
import { act, render, screen } from '@testing-library/react'
import type { FC } from 'react'
import { useInView } from '@shared/rbms/hooks/use-in-view'
import { fakeIntersectionObserver } from '@tests/support/fake-intersection-observer'

const observers = fakeIntersectionObserver()

const Panel: FC = () => {
    const { ref, isInView } = useInView()

    return <div ref={ref}>{isInView ? '읽는다' : '기다린다'}</div>
}

test('가장 가까운 세로 스크롤 영역을 기준으로 가까워지면 읽기 시작한다', () => {
    render(
        <div style={{ overflowY: 'auto' }}>
            <div data-testid='scroller' style={{ overflowY: 'auto' }}>
                <div>
                    <Panel />
                </div>
            </div>
        </div>,
    )

    expect(screen.getByText('기다린다')).toBeTruthy()
    expect(observers[0]?.root).toBe(screen.getByTestId('scroller'))

    act(() => observers[0]?.enter())
    expect(screen.getByText('읽는다')).toBeTruthy()
})

test('문서가 스크롤하면 화면을 기준으로 본다', () => {
    render(<Panel />)

    expect(observers.map(({ root }) => root)).toEqual([null])
})
