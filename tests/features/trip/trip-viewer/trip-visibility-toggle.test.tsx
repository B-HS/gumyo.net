import { describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import ko from '@shared/trip/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(ko)

const { TripVisibilityToggle } = await import('@features/trip/trip-viewer/trip-visibility-toggle')

describe('공개 스위치', () => {
    test('지금 상태를 글자와 스위치로 알린다', () => {
        render(<TripVisibilityToggle isPublic isPending={false} onChange={mock()} />)

        expect(screen.getByRole('switch', { name: '공개 여부: 공개' }).getAttribute('aria-checked')).toBe('true')
    })

    test('이름표를 눌러도 바뀐다', () => {
        const onChange = mock()
        render(<TripVisibilityToggle isPublic={false} isPending={false} onChange={onChange} />)
        fireEvent.click(screen.getByText('공개 여부: 비공개'))

        expect(onChange.mock.calls).toEqual([[true]])
    })

    test('저장하는 동안에는 누를 수 없다', () => {
        render(<TripVisibilityToggle isPublic={false} isPending onChange={mock()} />)

        expect(screen.getByRole<HTMLButtonElement>('switch').disabled).toBe(true)
    })
})
