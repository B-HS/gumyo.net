import { describe, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { PostFlags } from '@features/post-flags/post-flags'

const TRIGGER_NAME = '글 관리 더보기'
const LABELS = {
    trigger: TRIGGER_NAME,
    heading: '글 관리 #128',
    saving: '저장 중',
    delete: '삭제',
    flags: {
        isNotice: { on: '공지 해제', off: '공지로 고정' },
        isComment: { on: '댓글 닫기', off: '댓글 열기' },
        isHide: { on: '숨김 해제', off: '숨기기' },
    },
}
const FOCUS_SETTLE_MS = 20

const openMenu = () => act(async () => fireEvent.keyDown(screen.getByRole('button', { name: TRIGGER_NAME }), { key: 'ArrowDown' }))

const renderFlags = (props: Partial<ComponentProps<typeof PostFlags>> = {}) => {
    const onToggle = mock()
    render(
        <TooltipProvider>
            <PostFlags
                labels={LABELS}
                flags={{ isNotice: false, isComment: true, isHide: false }}
                pendingFlag={null}
                onToggle={onToggle}
                onRequestDelete={mock()}
                {...props}
            />
        </TooltipProvider>,
    )
    return onToggle
}

describe('PostFlags', () => {
    test('지금 상태에서 할 수 있는 일을 보이고 고른 값을 넘긴다', async () => {
        const onToggle = renderFlags()
        await openMenu()
        expect(screen.getAllByRole('menuitem').map(({ textContent }) => textContent)).toEqual(['공지로 고정', '댓글 닫기', '숨기기', '삭제'])

        await act(async () => {
            fireEvent.click(screen.getByRole('menuitem', { name: '댓글 닫기' }))
            await Bun.sleep(FOCUS_SETTLE_MS)
        })
        expect(onToggle.mock.calls).toEqual([['isComment']])
    })

    test('저장하는 동안 세 전환만 잠그고 더한 항목은 삭제 앞에 온다', async () => {
        renderFlags({ pendingFlag: 'isHide', extraItems: [{ key: 'cancel', label: '예약 취소', onSelect: mock() }] })
        const trigger = screen.getByRole('button', { name: TRIGGER_NAME })
        expect([trigger.getAttribute('aria-busy'), trigger.querySelector('[role="status"]')?.getAttribute('aria-label')]).toEqual(['true', '저장 중'])

        await openMenu()
        expect(screen.getAllByRole('menuitem').map((item) => [item.textContent, item.getAttribute('aria-disabled')])).toEqual([
            ['공지로 고정', 'true'],
            ['댓글 닫기', 'true'],
            ['숨기기', 'true'],
            ['예약 취소', null],
            ['삭제', null],
        ])
    })
})
