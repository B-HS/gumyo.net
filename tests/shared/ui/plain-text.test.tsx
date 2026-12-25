import { describe, expect, test } from 'bun:test'
import { render } from '@testing-library/react'
import { PlainText } from '@shared/ui/plain-text'

const TEXT = '첫 줄\n\n    들여 쓴 줄과   빈칸'

describe('PlainText', () => {
    test('줄바꿈과 빈칸을 그대로 두고 받은 클래스를 더한다', () => {
        const { container } = render(<PlainText className='text-xs'>{TEXT}</PlainText>)
        const paragraph = container.querySelector('p')

        expect(paragraph?.textContent).toBe(TEXT)
        expect(['whitespace-pre-wrap', 'wrap-anywhere', 'text-xs'].every((name) => paragraph?.classList.contains(name))).toBe(true)
    })
})
