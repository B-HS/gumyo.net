import { expect, test } from 'bun:test'
import { render } from '@testing-library/react'
import { DimensionText } from '@features/keyboard-studio/dimension-text/dimension-text'
import { StatusBar } from '@features/keyboard-studio/status-bar/status-bar'
import { CountText } from '@shared/ui/count-text'

test('수와 크기를 단위와 띄어 읽는다', () => {
    const { container } = render(
        <StatusBar>
            <CountText value={61} unit=' keys' />
            <DimensionText width='15.00' height='5.00' unit='u' />
        </StatusBar>,
    )

    expect(Array.from(container.querySelectorAll('[data-slot=status-bar] > *'), ({ textContent }) => textContent)).toEqual([
        '61 keys',
        '15.00 × 5.00 u',
    ])
})
