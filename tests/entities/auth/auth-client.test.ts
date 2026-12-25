import { expect, spyOn, test } from 'bun:test'

const fetchSpy = spyOn(globalThis, 'fetch')

const { authClient } = await import('@entities/auth/auth-client')

test('지금 도메인의 /api/auth 를 쿠키와 함께 부른다', async () => {
    fetchSpy.mockResolvedValueOnce(Response.json(null)).mockResolvedValueOnce(Response.json({ success: true }))

    await authClient.getSession()
    await authClient.signOut()

    expect(fetchSpy.mock.calls.map(([url]) => String(url))).toEqual([
        `${window.location.origin}/api/auth/get-session`,
        `${window.location.origin}/api/auth/sign-out`,
    ])
    expect(fetchSpy.mock.lastCall?.[1]).toMatchObject({ method: 'POST', credentials: 'include' })
})

test('React hook 을 준다', () => {
    expect(authClient.useSession).toBeFunction()
})
