import { afterEach, describe, expect, mock, test } from 'bun:test'
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react'
import { SearchScopeMenu } from '@features/mail/search-scope-menu/search-scope-menu'
import { MailIntlWrapper } from '@tests/support/mail/mail-wrapper'

const renderMenu = (props: Partial<Parameters<typeof SearchScopeMenu>[0]> = {}) =>
    render(
        <MailIntlWrapper>
            <SearchScopeMenu isAllAccounts={false} isJunkIncluded={false} onAllAccountsChange={mock()} onIncludeJunkChange={mock()} {...props} />
        </MailIntlWrapper>,
    )

const openMenu = async (trigger: HTMLElement) => {
    fireEvent.pointerDown(trigger, { button: 0, ctrlKey: false })
    fireEvent.pointerUp(trigger, { button: 0 })
    fireEvent.click(trigger)
    await waitFor(() => expect(trigger.getAttribute('aria-expanded')).toBe('true'))
}

afterEach(cleanup)

describe('SearchScopeMenu', () => {
    test('켜진 범위가 없으면 개수 배지를 숨기고 이름에 개수를 넣지 않는다', () => {
        const { getByRole, container } = renderMenu()
        const trigger = getByRole('button', { name: 'Search scope' })
        expect(trigger.textContent).toBe('Scope')
        expect(trigger.getAttribute('data-size')).toBe('bar-sm')
        expect(container.querySelector('[data-slot="badge"]')).toBeNull()
    })

    test('켜진 범위 수를 배지와 접근성 이름으로 알린다', () => {
        const { getByRole, container } = renderMenu({ isAllAccounts: true })
        expect(getByRole('button', { name: 'Search scope, 1 option on' })).toBeDefined()
        expect(container.querySelector('[data-slot="badge"]')?.textContent).toBe('1')
    })

    test('항목을 고르면 바뀐 값을 넘기고 메뉴를 닫지 않는다', async () => {
        const onAllAccountsChange = mock()
        const onIncludeJunkChange = mock()
        const { getByRole } = renderMenu({ isJunkIncluded: true, onAllAccountsChange, onIncludeJunkChange })
        const trigger = getByRole('button', { name: 'Search scope, 1 option on' })
        await openMenu(trigger)

        fireEvent.click(getByRole('menuitemcheckbox', { name: 'All accounts' }))
        expect(onAllAccountsChange).toHaveBeenCalledWith(true)
        expect(trigger.getAttribute('aria-expanded')).toBe('true')

        fireEvent.click(getByRole('menuitemcheckbox', { name: 'Include trash & spam' }))
        expect(onIncludeJunkChange).toHaveBeenCalledWith(false)
    })
})
