import { afterEach, describe, expect, test } from 'bun:test'
import { cleanup, render, screen } from '@testing-library/react'
import type { MailContextState } from '@entities/mail/ai-session/ai-session.schema'
import { AiContextChip } from '@features/mail/ai-status/ai-context-chip'
import { MailIntlWrapper } from '@tests/support/mail/mail-wrapper'

const renderChip = (state: MailContextState, isCollecting = false) =>
    render(<AiContextChip state={state} isCollecting={isCollecting} />, { wrapper: MailIntlWrapper })

afterEach(cleanup)

describe('AI 가 읽는 범위 표시', () => {
    test('메일을 모으는 중이면 범위 대신 모으는 중이라고 알린다', () => {
        renderChip({ kind: 'thread', count: 3 }, true)
        expect(screen.getByText('Collecting context...')).toBeDefined()
        expect(screen.queryByText('Thread (3)')).toBeNull()
    })

    test.each([
        [{ kind: 'domain', domain: 'example.com', count: 4 }, 'example.com domain mail (4)'],
        [{ kind: 'thread', count: 3 }, 'Thread (3)'],
        [{ kind: 'folder', folderName: 'Inbox', count: 10 }, 'Folder: Inbox'],
        [{ kind: 'none' }, 'No context'],
    ] satisfies [MailContextState, string][])('범위 %o 를 글로 보인다', (state, text) => {
        renderChip(state)
        expect(screen.getByText(text)).toBeDefined()
    })
})
