import { describe, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { BadgeImage } from '@features/badge/badge-image/badge-image'

const STAND_IN_TEXT = /a stand-in is shown/

const renderImage = (props: Partial<ComponentProps<typeof BadgeImage>>) =>
    render(
        <BadgeImage
            path='/api/image.svg?text=TypeScript'
            label='TypeScript'
            width={250}
            height={50}
            displayScale={1.2}
            variant='stage'
            isRefreshing={false}
            isComplete
            problem={null}
            onRetry={mock()}
            {...props}
        />,
    )

describe('BadgeImage', () => {
    test('처음 불러오는 동안에는 뼈대만 보인다', () => {
        renderImage({ path: null })
        expect(screen.queryByRole('status', { name: 'Loading the picture' })).not.toBeNull()
        expect(screen.queryByRole('img')).toBeNull()
    })

    test('고치는 동안 이전 그림을 흐리게 남긴다', () => {
        renderImage({ isRefreshing: true })
        const region = screen.getByRole('img', { name: 'TypeScript' }).parentElement
        expect(region?.getAttribute('aria-busy')).toBe('true')
        expect(region?.className).toContain('opacity-60')
    })

    test('실패하면 이유를 알리고 다시 시도한다', async () => {
        const handleRetry = mock()
        renderImage({ path: null, problem: 'Too many requests', problemDescription: 'Wait a minute and try again.', onRetry: handleRetry })
        expect(screen.getByRole('alert').textContent).toContain('Wait a minute and try again.')

        await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Try again' })))
        expect(handleRetry).toHaveBeenCalledTimes(1)
    })

    test('버튼 안에 들어가는 그림은 실패해도 버튼을 더 만들지 않는다', () => {
        renderImage({ variant: 'inline', path: null, problem: 'Too many requests' })
        expect(screen.queryByText('TypeScript')).not.toBeNull()
        expect(screen.queryByRole('button')).toBeNull()
    })

    test('빠진 그림의 안내는 크게 보기에만 있다', () => {
        const { unmount } = renderImage({ isComplete: false })
        expect(screen.queryByText(STAND_IN_TEXT)).not.toBeNull()
        unmount()

        renderImage({ isComplete: false, variant: 'inline' })
        expect(screen.queryByText(STAND_IN_TEXT)).toBeNull()
    })
})
