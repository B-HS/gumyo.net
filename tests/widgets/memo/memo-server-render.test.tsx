import { expect, mock, test } from 'bun:test'
import * as navigation from 'next/navigation'
import { renderToString } from 'react-dom/server'
import { QueryClient } from '@tanstack/react-query'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { SetLocaleContext } from '@shared/i18n/use-set-locale'
import memoKo from '@shared/memo/messages/ko.json'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { mockNextIntl } from '@tests/support/next-intl'
import { withoutBrowser } from '@tests/support/without-browser'

const USER = { id: 'user-1', name: '김하늘', email: 'sky@example.com', role: 'admin' }
const address = { current: '/app' }

mock.module('@entities/auth/auth-client', () => ({ authClient: { signOut: mock(), getSession: mock() } }))
mock.module('next/navigation', () => ({
    ...navigation,
    useRouter: () => ({ refresh: mock() }),
    usePathname: () => new URL(address.current, 'https://memo.example').pathname,
    useSearchParams: () => new URL(address.current, 'https://memo.example').searchParams,
}))
mockNextIntl(memoKo)

const { MemoApp } = await import('@widgets/memo/memo-app/memo-app.client')

test.each([
    '/app',
    '/app/all',
    '/app/p/plan',
    '/app/p/plan?view=table',
    '/app/f/work',
    '/app/home',
    '/app/tags',
    '/app/tasks',
    '/app/library',
    '/app/calendar',
    '/app/ask',
    '/app/files',
    '/app/inbox',
    '/app/trash',
    '/app/quick',
    '/app/settings',
])('서버가 %s 를 브라우저 없이 그린다', (path) => {
    address.current = path
    const Wrapper = createQueryWrapper(new QueryClient())
    const html = withoutBrowser(() =>
        renderToString(
            <Wrapper>
                <SetLocaleContext value={() => undefined}>
                    <TooltipProvider>
                        <MemoApp user={USER} renderedAddress={path} defaultCollapsed={false} />
                    </TooltipProvider>
                </SetLocaleContext>
            </Wrapper>,
        ),
    )
    expect(html).toContain('메모')
})
