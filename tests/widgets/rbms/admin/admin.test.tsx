import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { ComponentProps, FC, ReactElement } from 'react'
import ko from '@shared/rbms/messages/ko.json'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { mockNextIntl } from '@tests/support/next-intl'
import { createDataResponse, stubHub } from '@tests/support/stub-hub'

const LinkStub: FC<ComponentProps<'a'>> = (props) => <a {...props} />

mockNextIntl(ko)
mock.module('@shared/i18n/navigation', () => ({ Link: LinkStub }))

const { showSuccess } = setUpFakeToast()
const { AiLimitsPanel } = await import('@widgets/rbms/admin/ai-limits-panel')
const { BuildListPanel } = await import('@widgets/rbms/admin/build-list-panel')

const { aiLimits, builds } = ko.browse.admin
const SHA256 = 'a'.repeat(64)
const BUILD = { sha256: 'b'.repeat(64), version: '1.0.0', platform: 'macos', channel: 'stable', released_at: 1, trusted: true, note: '' }
const LIMITS = { daily_calls: 30, concurrent_runs: 1, default_monthly_token_limit: null, updated_at: null }

let queryClient: QueryClient

const renderWithQuery = (element: ReactElement) => render(element, { wrapper: createQueryWrapper(queryClient) })

beforeEach(() => {
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
})

afterEach(() => {
    mock.restore()
})

test('빌드의 신뢰를 바꾸면 나머지 값은 그대로 보낸다', async () => {
    const calls = stubHub(({ method }) => createDataResponse(method === 'GET' ? [BUILD] : { ...BUILD, trusted: false }))
    renderWithQuery(<BuildListPanel />)
    fireEvent.click(await screen.findByRole('button', { name: builds.revokeTrust }))

    await waitFor(() => expect(showSuccess).toHaveBeenCalledWith(builds.markedUntrusted))
    expect(calls.find(({ method }) => method === 'POST')?.body).toEqual({ ...BUILD, trusted: false })
})

test('신뢰 바꾸기를 잇달아 두 번 눌러도 한 번만 보낸다', async () => {
    const calls = stubHub(({ method }) => createDataResponse(method === 'GET' ? [BUILD] : { ...BUILD, trusted: false }))
    renderWithQuery(<BuildListPanel />)
    const button = await screen.findByRole('button', { name: builds.revokeTrust })
    fireEvent.click(button)
    fireEvent.click(button)

    await waitFor(() => expect(showSuccess).toHaveBeenCalledWith(builds.markedUntrusted))
    expect(calls.filter(({ method }) => method === 'POST')).toHaveLength(1)
})

test.each([
    ['빌드', BuildListPanel, [BUILD]],
    ['AI 한도', AiLimitsPanel, LIMITS],
])('%s 다시 시도가 성공하면 불러온 자리로 초점이 간다', async (_name, Panel, data) => {
    let hasFailed = true
    stubHub(() => (hasFailed ? Response.json({}, { status: 500 }) : createDataResponse(data)))
    renderWithQuery(<Panel />)
    const button = await screen.findByRole('button', { name: ko.pages.shared.retry })
    hasFailed = false
    act(() => button.focus())
    fireEvent.click(button)

    await waitFor(() => expect(document.activeElement?.getAttribute('tabindex')).toBe('-1'))
    await waitFor(() => expect(document.activeElement?.querySelector('table, form') === null).toBe(false))
})

test('sha256 과 버전과 플랫폼이 있어야 빌드를 등록한다', async () => {
    const calls = stubHub(({ method }) => createDataResponse(method === 'GET' ? [] : BUILD))
    renderWithQuery(<BuildListPanel />)
    await screen.findByText(builds.empty)
    fireEvent.click(screen.getByRole('button', { name: builds.register }))
    const dialog = within(await screen.findByRole('dialog'))
    fireEvent.change(dialog.getByLabelText('sha256'), { target: { value: ` ${SHA256} ` } })
    fireEvent.change(dialog.getByLabelText(builds.version), { target: { value: '1.2.3' } })
    fireEvent.submit(dialog.getByLabelText('sha256'))
    expect(calls.filter(({ method }) => method === 'POST')).toHaveLength(0)

    fireEvent.change(dialog.getByLabelText(builds.platform), { target: { value: 'linux' } })
    fireEvent.submit(dialog.getByLabelText('sha256'))
    await waitFor(() => expect(showSuccess).toHaveBeenCalledWith(builds.registered))
    expect(calls.find(({ method }) => method === 'POST')?.body).toMatchObject({
        sha256: SHA256,
        version: '1.2.3',
        platform: 'linux',
        channel: 'stable',
        trusted: true,
        released_at: expect.any(Number),
    })
})

test('목록을 읽지 못한 것을 빈 목록으로 보이지 않는다', async () => {
    stubHub(() => Response.json({}, { status: 500 }))
    renderWithQuery(<BuildListPanel />)

    expect(await screen.findByText(builds.loadError)).toBeTruthy()
    expect(screen.queryByText(builds.empty) === null).toBe(true)
})

test('AI 한도는 범위 안에서 바뀌었을 때만 저장한다', async () => {
    const calls = stubHub(({ method }) => createDataResponse(method === 'GET' ? LIMITS : { ...LIMITS, daily_calls: 40, updated_at: 1 }))
    renderWithQuery(<AiLimitsPanel />)
    const input = await screen.findByLabelText(aiLimits.dailyCalls)
    fireEvent.submit(input)
    fireEvent.change(input, { target: { value: '1001' } })
    fireEvent.submit(input)
    expect(screen.getByText(aiLimits.rangeError.replace('{max, number}', '1,000'))).toBeTruthy()
    expect(calls.filter(({ method }) => method === 'PUT')).toHaveLength(0)

    fireEvent.change(input, { target: { value: '40' } })
    fireEvent.submit(input)
    fireEvent.submit(input)
    await waitFor(() => expect(showSuccess).toHaveBeenCalledWith(aiLimits.saved))
    expect(calls.filter(({ method }) => method === 'PUT')).toHaveLength(1)
    expect(calls.find(({ method }) => method === 'PUT')?.body).toEqual({ daily_calls: 40, concurrent_runs: 1, default_monthly_token_limit: null })
})
