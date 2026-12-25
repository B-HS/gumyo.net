import { describe, expect, test } from 'bun:test'
import { render } from '@testing-library/react'
import { IconCount } from '@shared/ui/icon-count'

describe('IconCount', () => {
    test('그림은 숨기고 이름은 화면 낭독기에만 준다', () => {
        const { container, getByText } = render(<IconCount icon={<svg />} label='댓글' value={1200} />)

        expect(container.querySelector('svg')?.closest('[aria-hidden=true]')).not.toBeNull()
        expect(getByText('댓글').className).toBe('sr-only')
        expect(getByText('1,200').closest('[aria-hidden]')).toBeNull()
    })
})
