import { describe, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { CommentManageMenu } from '@features/comment/comment-manage-menu.client'

const TRIGGER_NAME = '김하늘 님의 댓글 관리'
const LABELS = { trigger: TRIGGER_NAME, heading: '관리', makeSecret: '비밀로 전환', makePublic: '다시 공개', delete: '삭제' }
const FOCUS_SETTLE_MS = 20

const getTrigger = () => screen.getByRole('button', { name: TRIGGER_NAME })
const pressKey = (key: string) => act(async () => fireEvent.keyDown(getTrigger(), { key }))
const readItems = () => screen.queryAllByRole('menuitem').map(({ textContent }) => textContent)

const renderMenu = (props: Partial<ComponentProps<typeof CommentManageMenu>> = {}) => {
    const handlers = { onMakeSecret: mock(), onRequestDelete: mock() }
    render(<CommentManageMenu labels={LABELS} isSecret={false} isBusy={false} {...handlers} {...props} />)
    return handlers
}

describe('CommentManageMenu', () => {
    test('공개 댓글은 비밀로 바꾸거나 지울 수 있다', async () => {
        const { onMakeSecret } = renderMenu()
        await pressKey('ArrowDown')
        expect(readItems()).toEqual(['비밀로 전환', '삭제'])

        await act(async () => {
            fireEvent.click(screen.getByRole('menuitem', { name: '비밀로 전환' }))
            await Bun.sleep(FOCUS_SETTLE_MS)
        })
        expect(onMakeSecret).toHaveBeenCalledTimes(1)
    })

    test('이미 비밀이면 삭제만 있고 되돌릴 수 있을 때만 공개가 있다', async () => {
        renderMenu({ isSecret: true })
        await pressKey('ArrowDown')
        expect(readItems()).toEqual(['삭제'])
    })

    test('onMakePublic 을 넘기면 다시 공개할 수 있다', async () => {
        renderMenu({ isSecret: true, onMakePublic: mock() })
        await pressKey('ArrowDown')
        expect(readItems()).toEqual(['다시 공개', '삭제'])
    })

    test('처리하는 동안 누름과 글쇠로 열리지 않고 초점은 남는다', async () => {
        renderMenu({ isBusy: true })
        getTrigger().focus()
        await act(async () => fireEvent.pointerDown(getTrigger(), { button: 0, ctrlKey: false }))
        await pressKey('Enter')
        await pressKey(' ')
        await pressKey('ArrowDown')

        expect(screen.queryByRole('menu')).toBeNull()
        expect([getTrigger().getAttribute('aria-disabled'), getTrigger().hasAttribute('disabled')]).toEqual(['true', false])
        expect(document.activeElement === getTrigger()).toBe(true)
        expect(fireEvent.keyDown(getTrigger(), { key: 'Tab' })).toBe(true)
    })
})
