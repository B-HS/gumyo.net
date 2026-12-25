import { describe, it, expect } from 'bun:test'
import { act, render } from '@testing-library/react'
import { Popover, PopoverContent } from '@sharpening/core/components/popover'
import { PopoverAnchor } from '@shared/mail/ui/popover-anchor'

describe('PopoverAnchor', () => {
    it('패키지 Popover 안에서 기준 요소에 슬롯을 붙이고 내용을 연다', async () => {
        const view = await act(async () =>
            render(
                <Popover open>
                    <PopoverAnchor asChild>
                        <div data-testid='anchor'>Recipients</div>
                    </PopoverAnchor>
                    <PopoverContent>Suggestions</PopoverContent>
                </Popover>,
            ),
        )
        expect(view.getByTestId('anchor').getAttribute('data-slot')).toBe('popover-anchor')
        expect(view.getByText('Suggestions')).toBeDefined()
    })
})
