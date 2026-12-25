import { describe, expect, test } from 'bun:test'
import { render } from '@testing-library/react'
import { PROSE_CLASS_NAME } from '@shared/constants/prose-class-name'
import { Prose } from '@shared/ui/prose'

describe('Prose', () => {
    test('편집기와 같은 본문 클래스에 받은 클래스와 속성을 더한다', () => {
        const { container } = render(
            <Prose lang='ja' className='bg-card p-4'>
                本文
            </Prose>,
        )
        const prose = container.querySelector<HTMLElement>('[data-slot=prose]')

        expect(prose?.className).toBe(`${PROSE_CLASS_NAME} bg-card p-4`)
        expect(prose?.lang).toBe('ja')
    })
})
