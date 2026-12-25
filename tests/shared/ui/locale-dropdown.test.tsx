import { describe, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { LocaleDropdown } from '@shared/ui/locale-dropdown'

const renderDropdown = async (isPending = false) => {
    const handleChange = mock()
    render(
        <TooltipProvider>
            <LocaleDropdown value='ko' label='언어: {current}' menuLabel='언어 선택' isPending={isPending} onChange={handleChange} />
        </TooltipProvider>,
    )
    const button = screen.getByRole('button', { name: '언어: 한국어' })
    await act(async () => fireEvent.keyDown(button, { key: 'Enter' }))
    return { button, handleChange }
}

describe('LocaleDropdown', () => {
    test('언어마다 lang 이 있고 지금 언어가 표시된다', async () => {
        await renderDropdown()
        const items = screen.getAllByRole('menuitemradio')

        expect(items.map((item) => [item.textContent, item.lang, item.getAttribute('aria-checked')])).toEqual([
            ['한국어', 'ko', 'true'],
            ['日本語', 'ja', 'false'],
            ['English', 'en', 'false'],
        ])
        expect(screen.getByRole('group', { name: '언어 선택' })).toBeDefined()
    })

    test('다른 언어를 고르면 알리고 메뉴를 닫는다', async () => {
        const { handleChange } = await renderDropdown()
        fireEvent.click(screen.getByRole('menuitemradio', { name: 'English' }))

        expect(handleChange.mock.calls).toEqual([['en']])
        expect(screen.queryByRole('menu')).toBeNull()
    })

    test('언어를 바꾸는 동안에는 열리지 않고 초점은 남는다', async () => {
        const { button } = await renderDropdown(true)

        expect(screen.queryByRole('menu')).toBeNull()
        expect([button.getAttribute('aria-busy'), button.getAttribute('aria-disabled'), button.hasAttribute('disabled')]).toEqual([
            'true',
            'true',
            false,
        ])
    })
})
