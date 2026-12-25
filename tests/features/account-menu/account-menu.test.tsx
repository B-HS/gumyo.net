import { describe, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { DropdownMenuCheckboxItem, DropdownMenuItem } from '@sharpening/core/components/dropdown-menu'
import { AccountMenu } from '@features/account-menu/account-menu'

const USER = { name: '김하늘', username: 'haneul', email: 'haneul@example.com', avatarUrl: null }
const LABELS = { trigger: '계정 메뉴, {name}', signOut: '로그아웃' }
const TRIGGER_NAME = '계정 메뉴, 김하늘'

const renderMenu = async (props: Partial<ComponentProps<typeof AccountMenu>> = {}) => {
    const onSignOut = mock()
    render(<AccountMenu variant='sidebar' user={USER} labels={LABELS} onSignOut={onSignOut} {...props} />)
    const trigger = screen.getByRole('button', { name: TRIGGER_NAME })
    await act(async () => fireEvent.keyDown(trigger, { key: 'Enter' }))
    return { trigger, onSignOut }
}

const countSeparators = () => screen.getAllByRole('separator').length

describe('AccountMenu', () => {
    test('이름, 이름과 다른 사용자명, 이메일을 원래 글자로 보인다', async () => {
        await renderMenu()
        const menu = within(screen.getByRole('menu'))

        expect(menu.getByText('김하늘')).toBeDefined()
        expect(menu.getByText('@haneul')).toBeDefined()
        expect(menu.getByText('haneul@example.com').closest('[data-slot="dropdown-menu-label"]')).toBeNull()
    })

    test.each([null, undefined, '김하늘'])('사용자명이 없거나 이름과 같으면 보이지 않는다: %p', async (username) => {
        await renderMenu({ user: { ...USER, username } })

        expect(screen.queryByText(/^@/)).toBeNull()
    })

    test('항목이 없으면 로그아웃 위의 선은 하나다', async () => {
        await renderMenu({ children: [false, null] })

        expect(countSeparators()).toBe(1)
        expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual(['로그아웃'])
    })

    test('항목은 선 두 개 사이에 놓이고 로그아웃이 마지막이다', async () => {
        await renderMenu({ children: <DropdownMenuItem>내 페이지</DropdownMenuItem> })

        expect(countSeparators()).toBe(2)
        expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual(['내 페이지', '로그아웃'])
    })

    test('키보드로 로그아웃을 고르면 알리고 닫힌다', async () => {
        const onOpenChange = mock()
        const { onSignOut } = await renderMenu({ onOpenChange })
        await act(async () => fireEvent.keyDown(screen.getByRole('menuitem', { name: '로그아웃' }), { key: 'Enter' }))

        expect(onSignOut).toHaveBeenCalledTimes(1)
        expect(screen.queryByRole('menu')).toBeNull()
        expect(onOpenChange.mock.calls).toEqual([[true], [false]])
    })

    test('켜고 끄는 항목이 닫힘을 막으면 메뉴가 남는다', async () => {
        const onCheckedChange = mock()
        await renderMenu({
            children: (
                <DropdownMenuCheckboxItem checked={false} onCheckedChange={onCheckedChange} onSelect={(event) => event.preventDefault()}>
                    모션 줄이기
                </DropdownMenuCheckboxItem>
            ),
        })
        fireEvent.click(screen.getByRole('menuitemcheckbox', { name: '모션 줄이기' }))

        expect(onCheckedChange.mock.calls).toEqual([[true]])
        expect(screen.queryByRole('menu')).not.toBeNull()
    })

    test('로그아웃하는 동안에는 이름과 초점을 두고 열리지 않는다', async () => {
        const { trigger } = await renderMenu({ isSigningOut: true })

        expect(screen.queryByRole('menu')).toBeNull()
        expect([trigger.getAttribute('aria-busy'), trigger.getAttribute('aria-disabled'), trigger.hasAttribute('disabled')]).toEqual([
            'true',
            'true',
            false,
        ])
        expect(trigger.textContent).toBe('김하늘')
    })

    test('접힌 사이드바와 머리말에서는 이름 글자를 감추고 접근성 이름만 남긴다', () => {
        const props = { user: USER, labels: LABELS, onSignOut: () => undefined }
        render(
            <>
                <AccountMenu {...props} variant='sidebar' isCollapsed />
                <AccountMenu {...props} variant='header' />
            </>,
        )

        expect(screen.getAllByRole('button', { name: TRIGGER_NAME }).map((button) => button.textContent)).toEqual(['김', '김'])
    })
})
