import { afterEach, describe, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { SiteSettingsSaveRequest } from '@entities/site-settings/site-settings.schema'
import type { SiteSettingsFormProps, SiteSettingsSaveResult } from '@features/site-settings-form/site-settings-form.client'
import { createActionFailure } from '@shared/api/action-result'
import { ApiError } from '@shared/api/api-error'
import { SITE_SETTINGS, SITE_SETTINGS_LABELS } from '@tests/support/site-settings-form'

const navigation = await import('next/navigation')
const toast = { success: mock(), error: mock() }

mock.module('next/navigation', () => ({ ...navigation, useRouter: () => ({ push: mock() }) }))
mock.module('sonner', () => ({ toast }))

const { TooltipProvider } = await import('@sharpening/core/components/tooltip')
const { SiteSettingsForm } = await import('@features/site-settings-form/site-settings-form.client')

const CONFLICT = createActionFailure(new ApiError('BLOG_SITE_LINK_CONFLICT', undefined, { status: 409 }))

const toResult = ({ profile, about, tools }: SiteSettingsSaveRequest, version = 'v2'): SiteSettingsSaveResult => {
    const toLink = (link: SiteSettingsSaveRequest['about'][number], index: number) => ({
        ...link,
        id: link.id ?? index + 10,
        slug: 'link',
        sortOrder: index,
    })

    return { success: true, data: { version, profile, about: about.map(toLink), tools: tools.map(toLink) } }
}

const renderForm = (props: Partial<SiteSettingsFormProps> = {}) => {
    const onSave = mock(props.onSave ?? (async (request: SiteSettingsSaveRequest) => toResult(request)))
    const onReload = mock(props.onReload ?? (async () => ({ ...SITE_SETTINGS, version: 'latest' })))
    render(
        <TooltipProvider>
            <SiteSettingsForm initial={SITE_SETTINGS} labels={SITE_SETTINGS_LABELS} {...props} onSave={onSave} onReload={onReload} />
        </TooltipProvider>,
    )
    return { onSave, onReload }
}

const getInput = (name: string) => screen.getByRole<HTMLInputElement>('textbox', { name })
const getButton = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name })
const type = (name: string, value: string) => fireEvent.change(getInput(name), { target: { value } })
const press = (name: string) => act(async () => fireEvent.click(getButton(name)))
const submit = () => act(async () => fireEvent.submit(document.querySelector('form')!))
const readStatus = () => screen.getByRole('status').textContent
const waitForStatus = (status: string) => waitFor(() => expect(readStatus()).toStartWith(status))
const hasAlert = () => screen.queryAllByRole('alert').length > 0
const readActive = () => document.activeElement?.getAttribute('name')
const readActiveSlot = () => document.activeElement?.getAttribute('data-slot')
const readLinks = (links: SiteSettingsSaveRequest['about']) => links.map(({ id, label }) => [id, label])

const pressWithKeyboard = async (name: string) => {
    getButton(name).focus()
    await press(name)
}

const renderSlowForm = () => {
    const { promise: held, resolve: release } = Promise.withResolvers<void>()
    const { onSave } = renderForm({
        onSave: async (request) => {
            await held
            return toResult(request)
        },
    })

    return { onSave, finishSave: () => act(async () => release()) }
}

afterEach(() => {
    toast.success.mockClear()
    toast.error.mockClear()
})

describe('SiteSettingsForm', () => {
    test('바뀐 것이 있을 때만 저장할 수 있고 원래 값으로 돌리면 다시 막힌다', () => {
        renderForm()
        expect([readStatus(), getButton('저장').disabled]).toEqual(['', true])

        type('이름', '김하늘')
        expect([readStatus(), getButton('저장').disabled]).toEqual(['저장 안 된 변경', false])

        type('이름', 'Haneul Kim ')
        expect([readStatus(), getButton('저장').disabled]).toEqual(['', true])
    })

    test('받은 막대와 안내를 그리고 바뀐 것이 생기고 없어질 때 알린다', () => {
        const onDirtyChange = mock()
        renderForm({ toolbar: <nav aria-label='탭' />, notice: <p>안내</p>, onDirtyChange })

        type('이름', '김하늘')
        type('핸들', '@sky')
        type('이름', 'Haneul Kim')
        type('핸들', '@haneul')
        expect([screen.queryAllByRole('navigation').length, screen.queryAllByText('안내').length]).toEqual([1, 1])
        expect(onDirtyChange.mock.calls).toEqual([[false], [true], [false]])
    })

    test('읽은 버전과 함께 저장하고 다음 저장은 새 버전을 보낸다', async () => {
        const { onSave } = renderForm()

        type('이름', '김하늘')
        await press('저장')
        await waitForStatus('저장됨')
        expect(toast.success.mock.calls).toEqual([['저장했습니다']])

        type('핸들', '@sky')
        await press('저장')
        await waitFor(() => expect(onSave).toHaveBeenCalledTimes(2))
        expect(onSave.mock.calls.map(([{ version, profile }]) => [version, profile.name, profile.handle])).toEqual([
            ['v1', '김하늘', '@haneul'],
            ['v2', '김하늘', '@sky'],
        ])
    })

    test('저장하는 동안에는 Enter 로도 다시 보내지 않고 그사이 고친 값을 남긴다', async () => {
        const { onSave, finishSave } = renderSlowForm()

        type('이름', '김하늘')
        await press('저장')
        await waitForStatus('저장 중')
        await submit()
        type('핸들', '@later')
        expect(onSave).toHaveBeenCalledTimes(1)

        await finishSave()
        expect([getInput('핸들').value, readStatus()]).toEqual(['@later', '저장 안 된 변경'])
    })

    test('저장하는 동안 다른 칸을 고쳐도 새 링크는 받은 id 로, 지운 줄은 빼고 다음에 보낸다', async () => {
        const { onSave, finishSave } = renderSlowForm()

        await press('도구 링크 추가')
        type('도구 2번 이름', '새 링크')
        type('도구 2번 주소', 'https://new.example.com')
        await press('소개 1번 삭제')
        await press('저장')
        type('핸들', '@later')
        await finishSave()
        expect([getInput('소개 1번 이름').value, screen.queryAllByText('삭제 예정').length]).toEqual(['메일', 0])

        await press('저장')
        await waitForStatus('저장됨')
        const [, [{ version, profile, about, tools }]] = onSave.mock.calls
        expect([version, profile.handle, readLinks(about), readLinks(tools)]).toEqual([
            'v2',
            '@later',
            [[2, '메일']],
            [
                [3, '일정'],
                [11, '새 링크'],
            ],
        ])
    })

    test('지우는 저장을 하는 동안 삭제를 되돌린 줄은 새 링크로 보낸다', async () => {
        const { onSave, finishSave } = renderSlowForm()

        await press('소개 1번 삭제')
        await press('저장')
        await press('소개 1번 삭제 되돌리기')
        await finishSave()
        expect(readStatus()).toBe('저장 안 된 변경')

        await press('저장')
        await waitForStatus('저장됨')
        expect(readLinks(onSave.mock.calls[1][0].about)).toEqual([
            [null, '코드 저장소'],
            [2, '메일'],
        ])
    })

    test('링크 줄에서 저장해도 쓰던 칸에 초점이 남는다', async () => {
        renderForm()

        await press('도구 링크 추가')
        type('도구 2번 이름', '새 링크')
        type('도구 2번 주소', 'https://new.example.com')
        const [savedInput, addedInput] = [getInput('소개 1번 이름'), getInput('도구 2번 이름')]
        addedInput.focus()
        await submit()
        await waitForStatus('저장됨')

        expect([savedInput.isConnected, addedInput.isConnected, readActive()]).toEqual([true, true, 'tools.1.label'])
    })

    test('틀린 값이 있으면 보내지 않고 첫 번째 틀린 칸으로 초점을 옮긴다', async () => {
        const { onSave } = renderForm()

        type('소개 2번 주소', 'http://example.com')
        type('도구 1번 이름', ' ')
        await press('저장')
        await waitForStatus('입력 확인 필요')
        await waitFor(() => expect(readActive()).toBe('about.1.href'))

        const input = getInput('소개 2번 주소')
        expect(input.getAttribute('aria-invalid')).toBe('true')
        expect(document.getElementById(input.getAttribute('aria-describedby') ?? '')?.textContent).toBe('https:// 또는 mailto: 로 시작해 주세요')
        expect(onSave).not.toHaveBeenCalled()
    })

    test('틀린 줄을 삭제 예정으로 바꾸면 저장 상태도 돌아온다', async () => {
        renderForm()

        type('소개 1번 이름', '')
        await press('저장')
        await waitForStatus('입력 확인 필요')
        await press('소개 1번 삭제')
        expect(readStatus()).toBe('저장 안 된 변경')
    })

    test.each([
        ['코드에 맞는 문구가 있으면 그 문구로', 'FORBIDDEN', '권한이 없습니다'],
        ['없으면 기본 문구로', 'INTERNAL_ERROR', '저장하지 못했습니다'],
    ])('저장에 실패하면 입력을 남기고 %s 알린다', async (_, code, message) => {
        renderForm({ onSave: async () => createActionFailure(new ApiError(code)) })

        type('이름', '김하늘')
        await press('저장')
        await waitForStatus('저장 실패')
        expect([getInput('이름').value, toast.error.mock.calls]).toEqual(['김하늘', [[message]]])
    })

    test('부르는 것 자체가 실패해도 저장 실패로 본다', async () => {
        renderForm({ onSave: async () => Promise.reject(new TypeError('offline')) })

        type('이름', '김하늘')
        await press('저장')
        await waitForStatus('저장 실패')
        expect(getButton('저장').getAttribute('aria-disabled')).toBeNull()
    })

    test('저장에 실패한 뒤 손으로 원래 값으로 돌리면 저장이 막힌다', async () => {
        renderForm({ onSave: async () => createActionFailure(new ApiError('NETWORK')) })

        type('이름', '김하늘')
        await press('저장')
        await waitForStatus('저장 실패')
        type('이름', 'Haneul Kim')
        expect([readStatus(), getButton('저장').disabled, getButton('되돌리기').disabled]).toEqual(['', true, true])
    })

    test('충돌하면 최신 버전을 읽어 덮어쓴다', async () => {
        const { onSave, onReload } = renderForm({ onSave: async (request) => (request.force ? toResult(request) : CONFLICT) })

        type('이름', '김하늘')
        await press('저장')
        await waitForStatus('저장 충돌')
        expect([screen.getByRole('alert').textContent?.includes('다른 곳에서 바뀌었습니다'), getInput('이름').value]).toEqual([true, '김하늘'])
        expect(readActiveSlot()).toBe('site-settings-conflict')

        await pressWithKeyboard('내 내용으로 덮어쓰기')
        await waitForStatus('저장됨')
        expect(readActiveSlot()).toBe('site-profile-section-editor')
        expect(onReload).toHaveBeenCalledTimes(1)
        expect(onSave.mock.calls.at(-1)?.[0]).toMatchObject({ version: 'latest', force: true, profile: { name: '김하늘' } })
        expect(hasAlert()).toBe(false)
    })

    test('최신 내용을 불러오면 입력을 버리고 충돌 안내를 닫는다', async () => {
        renderForm({
            onSave: async () => CONFLICT,
            onReload: async () => ({ ...SITE_SETTINGS, version: 'latest', about: [] }),
        })

        type('이름', '김하늘')
        await press('저장')
        await waitForStatus('저장 충돌')
        await pressWithKeyboard('최신 내용 불러오기')

        await waitFor(() => expect(hasAlert()).toBe(false))
        expect(readActiveSlot()).toBe('site-profile-section-editor')
        expect([getInput('이름').value, readStatus(), screen.queryAllByRole('textbox', { name: '소개 1번 이름' }).length]).toEqual([
            'Haneul Kim',
            '',
            0,
        ])
    })

    test('충돌 안내 밖에서 쓰고 있으면 안내가 닫혀도 초점을 옮기지 않는다', async () => {
        renderForm({ onSave: async (request) => (request.force ? toResult(request) : CONFLICT) })

        type('이름', '김하늘')
        await press('저장')
        await waitForStatus('저장 충돌')
        getInput('핸들').focus()
        await press('내 내용으로 덮어쓰기')
        await waitForStatus('저장됨')

        expect(readActive()).toBe('profile.handle')
    })

    test('최신 내용을 읽지 못하면 충돌 안내와 입력을 남긴다', async () => {
        renderForm({ onSave: async () => CONFLICT, onReload: async () => Promise.reject(new ApiError('NETWORK')) })

        type('이름', '김하늘')
        await press('저장')
        await waitForStatus('저장 충돌')
        await press('내 내용으로 덮어쓰기')

        await waitFor(() => expect(toast.error.mock.calls).toEqual([['불러오지 못했습니다']]))
        expect([getInput('이름').value, readStatus(), getButton('최신 내용 불러오기').disabled]).toEqual(['김하늘', '저장 충돌', false])
    })

    test('되돌리기는 확인한 뒤 줄의 순서와 값을 저장한 때로 돌린다', async () => {
        renderForm()

        await press('소개 1번 아래로')
        expect(getInput('소개 1번 이름').value).toBe('메일')

        await press('되돌리기')
        fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: '버리기' }))
        await waitFor(() => expect(getInput('소개 1번 이름').value).toBe('코드 저장소'))
        expect(readStatus()).toBe('')
    })
})
