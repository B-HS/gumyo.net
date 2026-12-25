import { afterEach, expect, mock, test } from 'bun:test'
import { cleanup, render, screen } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { MailSyncLogQuickView } from '@widgets/gumyo/mail-sync/mail-sync-log-quick-view.client'

type Log = ComponentProps<typeof MailSyncLogQuickView>['log']

const LOG: Log = {
    id: 1,
    accountId: 3,
    accountEmail: 'box@example.com',
    folderId: null,
    folderName: null,
    syncType: 'incremental',
    status: 'error',
    messagesAdded: 0,
    messagesUpdated: null,
    messagesDeleted: null,
    durationMs: 1200,
    errorMessage: 'first line\nsecond line',
    startedAt: '2026-12-25T01:00:00.000Z',
    completedAt: null,
    createdAt: '2026-12-25T01:00:00.000Z',
}

const open = (log: Log) =>
    render(
        <TooltipProvider>
            <MailSyncLogQuickView log={log} isOpen onOpenChange={mock()} />
        </TooltipProvider>,
    )

afterEach(cleanup)

test('실패한 이유 전문을 줄바꿈까지 보이고 폴더가 없으면 모든 폴더다', () => {
    open(LOG)

    const reason = screen.getByText(/first line/)
    expect(reason.textContent).toBe('first line\nsecond line')
    expect(reason.className).toContain('whitespace-pre-wrap')
    expect(screen.getByText('모든 폴더')).toBeTruthy()
    expect(screen.queryByText('사용자')).toBeNull()
})

test('관리자의 기록에는 사용자가 있고, 성공한 기록에는 이유가 없다', () => {
    open({ ...LOG, status: 'success', errorMessage: null, userEmail: 'kim@example.com' })

    expect(screen.getByText('kim@example.com')).toBeTruthy()
    expect(screen.queryByText('실패 이유')).toBeNull()
})
