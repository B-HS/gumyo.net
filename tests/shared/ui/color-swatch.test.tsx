import { describe, expect, test } from 'bun:test'
import { render } from '@testing-library/react'
import { ColorSwatch } from '@shared/ui/color-swatch'

describe('ColorSwatch', () => {
    test('읽히지 않는 장식이고 색을 클래스나 style 로 받는다', () => {
        const { container } = render(
            <>
                <ColorSwatch className='bg-chart-1' />
                <ColorSwatch size={8} style={{ backgroundColor: 'rgb(1, 2, 3)' }} />
            </>,
        )
        const swatches = [...container.querySelectorAll<HTMLElement>('span[aria-hidden=true]')]

        expect(swatches.map(({ classList }) => [classList.contains('size-2.5'), classList.contains('size-2')])).toEqual([
            [true, false],
            [false, true],
        ])
        expect(swatches[0]?.classList.contains('bg-chart-1')).toBe(true)
        expect(swatches[1]?.style.backgroundColor).toBe('rgb(1, 2, 3)')
    })
})
