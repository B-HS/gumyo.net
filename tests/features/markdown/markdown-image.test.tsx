import { describe, expect, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { MarkdownImage } from '@features/markdown/markdown-image.client'

const SRC = 'https://images.example.test/a.png'
const FALLBACK_LABEL = 'Failed to load'

const renderImage = (props?: Partial<ComponentProps<typeof MarkdownImage>>) => {
    const { container } = render(
        <MarkdownImage source={{ src: SRC, loading: 'lazy' }} alt='river' fallbackLabel={FALLBACK_LABEL} isBlock isEager={false} {...props} />,
    )

    return { frame: container.querySelector<HTMLElement>('[data-slot=markdown-image]'), image: container.querySelector('img') }
}

const failImage = (image: Element | null) => {
    if (image) fireEvent.error(image)

    return screen.getByRole<HTMLElement>('img')
}

describe('MarkdownImage', () => {
    test('불러오기 전에도 그림을 숨기지 않고 다 불러오면 자리 표시를 지운다', () => {
        const { frame, image } = renderImage()

        expect(frame?.querySelectorAll('.animate-pulse').length).toBe(1)
        expect(image?.className).not.toContain('opacity')
        if (image) fireEvent.load(image)
        expect(frame?.querySelectorAll('.animate-pulse').length).toBe(0)
        expect(frame?.classList.contains('w-fit')).toBe(true)
    })

    test('실패하면 문구를 보이고 대체 텍스트를 이름으로 읽는다', () => {
        const fallback = failImage(renderImage({ caption: 'Kamo river' }).image)

        expect(fallback.getAttribute('aria-label')).toBe('river')
        expect(fallback.textContent).toBe(FALLBACK_LABEL)
        expect(screen.getByText('Kamo river').tagName).toBe('FIGCAPTION')
    })

    test('대체 텍스트가 없으면 실패 문구가 이름이 된다', () => {
        const { image } = renderImage({ alt: '' })

        expect(failImage(image).getAttribute('aria-label')).toBe(FALLBACK_LABEL)
    })

    test('크기를 알면 실패해도 같은 크기의 자리를 지킨다', () => {
        const { frame, image } = renderImage({ width: 960, height: 540 })
        const { style } = failImage(image)

        expect([style.width, style.aspectRatio]).toEqual(['960px', '960 / 540'])
        expect(frame?.classList.contains('w-fit')).toBe(true)
    })

    test('글자 사이의 작은 그림은 틀과 문구 없이 표시만 남긴다', () => {
        const { frame, image } = renderImage({ isBlock: false, width: 16, height: 16 })
        const fallback = failImage(image)

        expect(frame?.tagName).toBe('SPAN')
        expect(frame?.classList.contains('border')).toBe(false)
        expect(fallback.textContent).toBe('')
        expect(fallback.getAttribute('aria-label')).toBe('river')
    })

    test('바로 부를 그림은 받은 지연 로딩보다 앞선다', () => {
        expect(renderImage({ isEager: true }).image?.getAttribute('loading')).toBe('eager')
        expect(renderImage().image?.getAttribute('loading')).toBe('lazy')
    })
})
