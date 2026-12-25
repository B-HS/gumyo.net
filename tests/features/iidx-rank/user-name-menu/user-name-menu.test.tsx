import { describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ComponentProps, FC } from 'react'
import ko from '@shared/iidx-rank/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

const LinkStub: FC<ComponentProps<'a'>> = (props) => <a {...props} />

mockNextIntl(ko)
mock.module('@shared/i18n/navigation', () => ({ Link: LinkStub }))

const { UserNameMenu } = await import('@features/iidx-rank/user-name-menu/user-name-menu')

const USER = { handle: 'other_player', name: '다른 사람', isPublic: true }

const renderMenu = (props: Partial<ComponentProps<typeof UserNameMenu>> = {}) =>
    render(<UserNameMenu user={USER} canBlock onBlock={async () => true} {...props} />)

const openMenu = () => fireEvent.keyDown(screen.getByRole('button', { name: USER.name }), { key: 'Enter' })
const readItems = () => screen.getAllByRole('menuitem').map(({ textContent }) => textContent)
const openConfirm = async () => {
    openMenu()
    fireEvent.click(await screen.findByRole('menuitem', { name: ko.board.block }))
    return screen.findByRole('alertdialog')
}
const confirm = () => fireEvent.click(screen.getByRole('button', { name: ko.board.block }))

describe('이름 메뉴', () => {
    test('비공개이고 차단할 수 없으면 글자만 보인다', () => {
        renderMenu({ user: { ...USER, isPublic: false }, canBlock: false })

        expect(screen.getByText(USER.name)).toBeDefined()
        expect(screen.queryByRole('button')).toBeNull()
    })

    test('공개 프로필만 링크가 있고 차단할 수 있을 때만 차단이 있다', async () => {
        const { unmount } = renderMenu({ canBlock: false })
        openMenu()
        expect((await screen.findByRole('menuitem')).getAttribute('href')).toBe('/u/other_player')
        expect(readItems()).toEqual([ko.board.viewProfile])
        unmount()

        renderMenu({ user: { ...USER, isPublic: false } })
        openMenu()
        await screen.findByRole('menuitem')
        expect(readItems()).toEqual([ko.board.block])
    })
})

describe('차단 확인', () => {
    test('누구를 차단하는지 알리고 확인하기 전에는 차단하지 않는다', async () => {
        const onBlock = mock(async () => true)
        renderMenu({ onBlock })

        expect((await openConfirm()).textContent).toContain(USER.name)
        expect(onBlock).not.toHaveBeenCalled()
    })

    test('차단이 끝날 때까지 창을 열어 두고 끝나면 닫는다', async () => {
        const { promise, resolve } = Promise.withResolvers<boolean>()
        renderMenu({ onBlock: () => promise })
        await openConfirm()
        confirm()

        await waitFor(() => expect(screen.getByRole('button', { name: ko.board.block }).getAttribute('aria-busy')).toBe('true'))
        expect(screen.getByRole('alertdialog')).toBeDefined()

        resolve(true)
        await waitFor(() => expect(screen.queryAllByRole('alertdialog')).toHaveLength(0))
    })

    test('실패하면 창이 남아 다시 누를 수 있다', async () => {
        const onBlock = mock(async () => false)
        renderMenu({ onBlock })
        await openConfirm()
        confirm()

        await waitFor(() => expect(onBlock).toHaveBeenCalledTimes(1))
        await waitFor(() => expect(screen.getByRole('button', { name: ko.board.block }).getAttribute('aria-busy')).toBeNull())
        expect(screen.getByRole('alertdialog')).toBeDefined()

        confirm()
        await waitFor(() => expect(onBlock).toHaveBeenCalledTimes(2))
    })
})
