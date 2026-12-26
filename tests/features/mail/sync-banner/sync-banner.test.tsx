import { afterEach, describe, expect, mock, test } from 'bun:test'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { SyncBanner, type SyncBannerProps } from '@features/mail/sync-banner/sync-banner'
import { MailIntlWrapper } from '@tests/support/mail/mail-wrapper'

const renderBanner = (props: Partial<SyncBannerProps> = {}) => {
    const onStart = mock()
    const { container } = render(
        <SyncBanner state='idle' progress={{ synced: 0, totalEstimate: 0 }} error={null} isSyncNeeded={false} onStart={onStart} {...props} />,
        { wrapper: MailIntlWrapper },
    )
    return { container, onStart }
}

afterEach(cleanup)

describe('지난 메일 받기 안내 띠', () => {
    test('다 받았거나 받을 것이 없으면 그리지 않는다', () => {
        expect(renderBanner({ state: 'completed', isSyncNeeded: true }).container.innerHTML).toBe('')
        expect(renderBanner().container.innerHTML).toBe('')
    })

    test('받을 것이 있으면 시작 버튼을 둔다', () => {
        const { onStart } = renderBanner({ isSyncNeeded: true })
        expect(screen.getByText('Loading your emails...')).toBeDefined()

        fireEvent.click(screen.getByRole('button', { name: 'Start sync' }))
        expect(onStart).toHaveBeenCalledTimes(1)
    })

    test('받는 중에는 버튼 없이 도는 표시와 받은 수를 보인다', () => {
        const { container } = renderBanner({ state: 'syncing' })
        expect(screen.getByText('Syncing...')).toBeDefined()
        expect(container.querySelector('.animate-spin')).not.toBeNull()
        expect(screen.queryByRole('button')).toBeNull()

        renderBanner({ state: 'syncing', progress: { synced: 1500, totalEstimate: 0 } })
        expect(screen.getByText('1,500 messages synced')).toBeDefined()
        expect(screen.queryByRole('progressbar')).toBeNull()
    })

    test('전체 수를 알면 진행 막대를 함께 보인다', () => {
        renderBanner({ state: 'syncing', progress: { synced: 50, totalEstimate: 200 } })
        expect(screen.getByText('50 / 200 syncing... (25%)')).toBeDefined()
        expect(screen.getByRole('progressbar', { name: 'Syncing 25%' })).toBeDefined()
    })

    test.each([
        [{ code: 'failed', reason: { code: 'ODD_CODE', message: 'Connection timeout' } }, 'Connection timeout'],
        [
            { code: 'failed', reason: { code: 'MAIL_PROVIDER_ERROR', message: '메일 서버 연결에 실패했습니다' } },
            'The mail server could not be reached',
        ],
        [{ code: 'failed', reason: { code: 'NETWORK', message: 'NETWORK' } }, 'Sync failed'],
        [{ code: 'failed', reason: null }, 'Sync failed'],
        [null, 'Sync failed'],
        [{ code: 'stalled' }, 'Sync stopped: the mail server is not returning further progress'],
        [{ code: 'batch-limit' }, 'Sync stopped: batch limit reached'],
    ] satisfies [SyncBannerProps['error'], string][])('오류 %o 의 문구와 다시 하기를 보인다', (error, text) => {
        const { onStart } = renderBanner({ state: 'error', error })
        const banner = screen.getByRole('status')
        expect(screen.getByText(text)).toBeDefined()
        expect(banner.className).toContain('border-s-destructive')
        expect(banner.querySelector('svg.text-destructive')).not.toBeNull()

        fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
        expect(onStart).toHaveBeenCalledTimes(1)
    })
})
