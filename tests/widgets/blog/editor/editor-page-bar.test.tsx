import { beforeEach, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import type { EditorSession } from '@features/blog/editor/editor.type'
import { EditorSessionContext } from '@features/blog/editor/editor-session-context'
import { createEditorSession } from '@tests/support/create-editor-session'

const push = mock()
const navigation = await import('next/navigation')
mock.module('next/navigation', () => ({ ...navigation, useRouter: () => ({ push }) }))

const { EditorLeaveGuard } = await import('@widgets/blog/editor/editor-leave-guard.client')
const { EditorPageBar } = await import('@widgets/blog/editor/editor-page-bar.client')

const { saved: UNSAVED } = createEditorSession()
const DRAFT = { ...UNSAVED, postId: 7, status: 'draft' } as const

const renderBar = (overrides: Partial<EditorSession> = {}) =>
    render(
        <EditorSessionContext value={createEditorSession(overrides)}>
            <EditorLeaveGuard />
            <EditorPageBar />
        </EditorSessionContext>,
    )

const pressList = () => {
    let isAllowed = true
    const stop = (event: Event) => {
        isAllowed = !event.defaultPrevented
        event.preventDefault()
    }
    document.addEventListener('click', stop)
    fireEvent.click(screen.getByRole('link', { name: '글 목록' }))
    document.removeEventListener('click', stop)

    return isAllowed
}

beforeEach(() => push.mockClear())

test('새 글에는 번호와 미리보기가 없다', () => {
    renderBar()

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('새 글')
    expect(screen.getAllByRole('link').map((link) => link.textContent)).toEqual(['글 목록'])
})

test.each([
    [DRAFT, '초안', '미리보기', '/preview/7'],
    [{ ...DRAFT, status: 'scheduled' }, '예약', '미리보기', '/preview/7'],
    [{ ...DRAFT, status: 'published' }, '공개', '글 보기', '/article/7'],
    [{ ...DRAFT, status: 'published', isPublicHidden: true }, '숨김', '글 보기', '/preview/7'],
] as const)('상태에 맞는 배지와 볼 주소를 보인다 %#', (saved, badge, label, href) => {
    renderBar({ saved })

    expect(screen.getByText('#7')).toBeDefined()
    expect(screen.getByText(badge)).toBeDefined()
    expect(screen.getByRole('link', { name: label }).getAttribute('href')).toBe(href)
})

test.each([{ isDirty: true }, { isSaving: true }, { operation: 'publish' }] as const)(
    '바뀐 것이 있거나 처리하는 중에 글 목록을 누르면 묻는다 %#',
    async (state) => {
        renderBar({ saved: DRAFT, ...state })

        await act(async () => expect(pressList()).toBe(false))
        await screen.findByRole('alertdialog', { name: '저장하지 않고 나갈까요?' })
        expect(push).not.toHaveBeenCalled()

        await act(async () => fireEvent.click(screen.getByRole('button', { name: '나가기' })))
        expect(push.mock.calls).toEqual([['/article']])
    },
)

test('모두 저장되어 있으면 묻지 않는다', () => {
    renderBar({ saved: DRAFT })

    expect(pressList()).toBe(true)
    expect(screen.queryByRole('alertdialog')).toBeNull()
})
