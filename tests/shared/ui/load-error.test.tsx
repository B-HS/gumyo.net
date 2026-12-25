import { describe, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { type FC, useRef, useState } from 'react'
import { ActionAlert } from '@shared/ui/action-alert'
import { LoadError } from '@shared/ui/load-error'
import { focusByKeyboard } from '@tests/support/focus-by-keyboard'

const TEXT = { title: '목록을 불러오지 못했습니다', description: '잠시 뒤 다시 시도해 주세요.', retryLabel: '다시 시도' }

const RetrySample: FC = () => {
    const sectionRef = useRef<HTMLElement>(null)
    const [isLoaded, setIsLoaded] = useState(false)

    return (
        <section ref={sectionRef} aria-label='목록' tabIndex={-1}>
            {isLoaded ? <p>불러온 내용</p> : <LoadError {...TEXT} nextFocusRef={sectionRef} onRetry={() => setIsLoaded(true)} />}
        </section>
    )
}

const retry = () => act(async () => fireEvent.click(screen.getByRole('button', { name: TEXT.retryLabel })))
const isSectionFocused = () => document.activeElement === screen.getByRole('region', { name: '목록' })

describe('LoadError', () => {
    test('키보드로 누른 다시 시도가 성공하면 초점이 불러온 구역으로 간다', async () => {
        render(<RetrySample />)
        focusByKeyboard(screen.getByRole('button', { name: TEXT.retryLabel }))
        await retry()

        expect(screen.queryByText('불러온 내용')).not.toBeNull()
        expect(isSectionFocused()).toBe(true)
    })

    test('초점이 다른 곳에 있으면 다시 시도가 성공해도 옮기지 않는다', async () => {
        render(<RetrySample />)
        await retry()

        expect(screen.queryByText('불러온 내용')).not.toBeNull()
        expect(isSectionFocused()).toBe(false)
    })

    test('구역 안의 오류는 제목 단계를 만들지 않고 바로 읽힌다', () => {
        const { getByRole, queryByRole } = render(<LoadError {...TEXT} onRetry={mock()} />)
        const alert = within(getByRole('alert'))

        expect(alert.getByText(TEXT.title).parentElement?.tagName).toBe('P')
        expect(alert.getByRole('button', { name: TEXT.retryLabel }).getAttribute('type')).toBe('button')
        expect(queryByRole('heading')).toBeNull()
    })

    test('화면 전체의 오류는 제목으로 이름 붙은 구역이고 제목 단계를 바꿀 수 있다', () => {
        const { getByRole, rerender } = render(<LoadError {...TEXT} variant='page' secondaryAction={<a href='/'>홈으로</a>} onRetry={mock()} />)
        const region = within(getByRole('region', { name: TEXT.title }))

        expect(region.getByRole('heading', { level: 2 }).textContent).toBe(TEXT.title)
        expect(region.getByRole('link', { name: '홈으로' }).getAttribute('href')).toBe('/')

        rerender(<LoadError {...TEXT} variant='page' headingTag='h1' onRetry={mock()} />)
        expect(getByRole('heading', { level: 1 }).textContent).toBe(TEXT.title)
    })
})

describe('ActionAlert', () => {
    test('제목이 없으면 그림이 설명 앞에 오고 버튼 칸을 그리지 않는다', () => {
        const { getByRole } = render(<ActionAlert variant='destructive' icon={<svg />} description={TEXT.description} />)
        const alert = getByRole('alert')

        expect(alert.childElementCount).toBe(1)
        expect(alert.querySelector('svg')?.parentElement?.nextElementSibling?.textContent).toBe(TEXT.description)
        expect(alert.querySelector('svg')?.closest('[aria-hidden=true]')).not.toBeNull()
    })
})
