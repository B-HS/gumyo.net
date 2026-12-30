import { afterEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { AiSession } from '@entities/ai/ai.type'
import { AiSessionList, type AiSessionListProps } from '@features/mail/ai-session-list/ai-session-list'
import { MailIntlWrapper } from '@tests/support/mail/mail-wrapper'

const createSession = (session: Partial<AiSession> = {}): AiSession => ({
    id: 's1',
    provider: 'codex',
    modelId: 'sample-model',
    title: 'Past chat',
    featureKey: 'mail',
    lastMessageAt: '2024-01-15T10:00:00Z',
    createdAt: '2024-01-15T09:00:00Z',
    ...session,
})

const renderList = (props: Partial<AiSessionListProps> = {}) => {
    const handlers = { onSelect: mock(), onDelete: mock<AiSessionListProps['onDelete']>(async () => undefined), onRename: mock(), onRetry: mock() }
    const { container } = render(<AiSessionList sessions={[createSession()]} currentSessionId={null} isLoading={false} {...handlers} {...props} />, {
        wrapper: MailIntlWrapper,
    })
    return { container, ...handlers }
}

const chooseAction = async (name: string) => {
    fireEvent.pointerDown(screen.getByRole('button', { name: 'More actions' }), { button: 0 })
    fireEvent.click(await screen.findByRole('menuitem', { name }))
}

const openRename = async () => {
    await chooseAction('Rename')
    return screen.findByRole<HTMLInputElement>('textbox', { name: 'Rename' })
}

afterEach(cleanup)

describe('지난 AI 대화 목록', () => {
    test('불러오는 중이면 자리를 먼저 그린다', () => {
        const { container } = renderList({ sessions: [], isLoading: true })
        expect(screen.getByRole('status', { name: 'Loading...' })).toBeDefined()
        expect(container.querySelectorAll('[data-slot=skeleton]').length).toBeGreaterThan(0)
    })

    test('저장한 대화가 없으면 없다고 알린다', () => {
        renderList({ sessions: [] })
        expect(screen.getByText('No saved conversations.')).toBeDefined()
    })

    test('불러오지 못하면 알리고 다시 시도한다', () => {
        const onRetry = mock()
        renderList({ sessions: [], isError: true, onRetry })
        expect(screen.getByRole('alert').textContent).toContain("Couldn't load conversations.")

        fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
        expect(onRetry).toHaveBeenCalledTimes(1)
    })

    test('대화를 누르면 고르고 지금 대화를 표시한다', () => {
        const { onSelect } = renderList({ sessions: [createSession(), createSession({ id: 's2', title: null })], currentSessionId: 's1' })
        const current = screen.getByRole('button', { name: /Past chat/ })
        const other = screen.getByRole('button', { name: /Untitled/ })
        expect(current.getAttribute('aria-current')).toBe('true')
        expect(other.getAttribute('aria-current')).toBeNull()

        fireEvent.click(other)
        expect(onSelect).toHaveBeenCalledWith('s2')
    })

    test('이름을 고치고 Enter 로 저장한다. 글자를 조합하는 중의 Enter 는 저장하지 않는다', async () => {
        const { onRename } = renderList()
        const input = await openRename()
        fireEvent.change(input, { target: { value: ' Renamed chat ' } })

        fireEvent.keyDown(input, { key: 'Enter', isComposing: true })
        expect(onRename).not.toHaveBeenCalled()

        fireEvent.keyDown(input, { key: 'Enter' })
        expect(onRename.mock.calls).toEqual([['s1', 'Renamed chat']])
        expect(screen.queryByRole('textbox')).toBeNull()
    })

    test('이름을 고치다가 Escape 를 누르면 저장하지 않고 닫는다', async () => {
        const { onRename } = renderList()
        fireEvent.keyDown(await openRename(), { key: 'Escape' })
        expect(onRename).not.toHaveBeenCalled()
        expect(screen.queryByRole('textbox')).toBeNull()
        expect(screen.getByText('Past chat')).toBeDefined()
    })

    test('지우기는 확인을 받은 뒤에만 한다', async () => {
        const { onDelete } = renderList()
        await chooseAction('Delete')
        const dialog = await screen.findByRole('alertdialog', { name: 'Delete conversation?' })
        fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }))
        expect(onDelete).not.toHaveBeenCalled()

        await chooseAction('Delete')
        fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete' }))
        expect(onDelete.mock.calls).toEqual([['s1']])
        await waitFor(() => expect(screen.queryByRole('alertdialog') === null).toBe(true))
    })

    test('지우지 못하면 창을 닫지 않는다', async () => {
        const logError = spyOn(console, 'error').mockImplementation(() => undefined)
        renderList({ onDelete: () => Promise.reject(new Error('failed')) })
        await chooseAction('Delete')
        fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete' }))

        await waitFor(() => expect(logError).toHaveBeenCalled())
        expect(screen.queryByRole('alertdialog')).not.toBeNull()
        logError.mockRestore()
    })
})
