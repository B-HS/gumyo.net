import { beforeEach, expect, mock, test } from 'bun:test'
import { render, screen } from '@testing-library/react'

const VIEWER = {
    user: { id: 'user-1', name: '홍길동', email: 'hong@example.com', image: null, role: 'editor' },
    permissions: { dashboard: ['read'], post: ['read'] },
}
const REDIRECT = new Error('NEXT_REDIRECT')

const requireConsoleViewer = mock<(options: { section: string }) => Promise<typeof VIEWER>>()
const renderPage = mock(({ can }: { can: (permission: 'post:read' | 'post:write') => boolean }) => (
    <p>{`읽기 ${can('post:read')} 쓰기 ${can('post:write')}`}</p>
))

mock.module('@entities/gumyo/console-viewer/console-viewer.server', () => ({ requireConsoleViewer }))

const { withConsoleAccess } = await import('@widgets/gumyo/console-access/with-console-access')

const createProps = () => ({ params: Promise.resolve({}), searchParams: Promise.resolve({ page: '2' }) })

beforeEach(() => {
    renderPage.mockClear()
    requireConsoleViewer.mockReset()
    requireConsoleViewer.mockResolvedValue(VIEWER)
})

test('권한이 있으면 주소의 값과 권한 확인을 넘겨 그린다', async () => {
    const Page = withConsoleAccess({ section: 'admin', path: '/admin/blog/posts', permission: 'post:read' }, renderPage)
    render(await Page(createProps()))

    expect(screen.getByText('읽기 true 쓰기 false')).toBeTruthy()
    expect(renderPage.mock.lastCall?.[0]).toMatchObject({ viewer: VIEWER, params: {}, searchParams: { page: '2' } })
})

test('권한이 없으면 자료를 읽지 않고 제목 막대와 안내를 남긴다', async () => {
    const Page = withConsoleAccess({ section: 'admin', path: '/admin/users/[userId]', permission: 'user:list' }, renderPage)
    render(await Page(createProps()))

    expect(renderPage).not.toHaveBeenCalled()
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('사용자')
    expect(screen.getByText('볼 수 있는 권한이 없습니다')).toBeTruthy()
    expect(screen.getByRole('link', { name: '현황으로' }).getAttribute('href')).toBe('/admin')
    expect(document.body.textContent).not.toContain(VIEWER.user.email)
})

test('로그인으로 옮길 때는 그리지 않는다', async () => {
    requireConsoleViewer.mockRejectedValueOnce(REDIRECT)
    const Page = withConsoleAccess({ section: 'manage', path: '/manage' }, renderPage)

    await expect(Page(createProps())).rejects.toBe(REDIRECT)
    expect(renderPage).not.toHaveBeenCalled()
})
