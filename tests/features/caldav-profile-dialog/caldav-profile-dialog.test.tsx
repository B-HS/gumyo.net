import { afterEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { CaldavProfileDialog, type CaldavProfileDialogProps } from '@features/caldav-profile-dialog/caldav-profile-dialog'

const LABELS = {
    title: 'CalDAV 프로필 저장',
    name: '캘린더 이름',
    defaultName: '내 캘린더',
    description: '설명',
    descriptionPlaceholder: '설명 (선택)',
    accountDescription: '{name} CalDAV 계정 설정',
    server: '서버 주소',
    copyServer: '주소 복사',
    serverCopied: '주소를 복사했습니다',
    token: '비밀번호',
    showToken: '토큰 보기',
    hideToken: '토큰 숨기기',
    copyToken: '토큰 복사',
    tokenCopied: '토큰을 복사했습니다',
    copyFailed: '복사하지 못했습니다',
    cancel: '취소',
    save: '저장',
}
const TOKEN = 'sample-token'
const PROFILE_MIME_TYPE = 'application/x-apple-aspen-config'

const createObjectUrl = spyOn(URL, 'createObjectURL')
const clickLink = spyOn(HTMLAnchorElement.prototype, 'click')

const renderDialog = (props: Partial<CaldavProfileDialogProps> = {}) => {
    const onOpenChange = mock()
    render(
        <CaldavProfileDialog
            open
            caldavUrl='https://calendar.example.com/dav/'
            token={TOKEN}
            labels={LABELS}
            onOpenChange={onOpenChange}
            {...props}
        />,
    )
    return onOpenChange
}
const getInput = (name: string) => screen.getByLabelText<HTMLInputElement>(name)
const type = (name: string, value: string) => fireEvent.change(getInput(name), { target: { value } })
const save = async () => {
    const fileNames: string[] = []
    const blobs: Blob[] = []
    createObjectUrl.mockImplementation((blob) => {
        if (blob instanceof Blob) blobs.push(blob)
        return 'blob:profile'
    })
    clickLink.mockImplementation(function (this: HTMLAnchorElement) {
        fileNames.push(this.download)
    })
    await act(async () => fireEvent.click(screen.getByRole('button', { name: LABELS.save })))

    const [blob] = blobs
    const source = (await blob?.text()) ?? ''
    const root = new DOMParser().parseFromString(source, 'application/xml')
    const read = (key: string) =>
        Array.from(root.querySelectorAll('key'))
            .filter(({ textContent }) => textContent === key)
            .map(({ nextElementSibling }) => nextElementSibling?.textContent || nextElementSibling?.tagName)
    return { fileNames, source, type: blob?.type, read }
}

afterEach(() => {
    createObjectUrl.mockReset()
    clickLink.mockReset()
})

describe('CaldavProfileDialog', () => {
    test('기본 이름이 없으면 넘긴 문구를 쓰고 이름이 비면 저장할 수 없다', () => {
        renderDialog({ defaultName: null })
        expect(getInput(LABELS.name).value).toBe(LABELS.defaultName)

        type(LABELS.name, '  ')
        expect(screen.getByRole<HTMLButtonElement>('button', { name: LABELS.save }).disabled).toBe(true)
    })

    test('토큰은 가린 채로 열리고 눌러야 보인다', () => {
        renderDialog()
        expect([getInput(LABELS.token).type, getInput(LABELS.token).readOnly]).toEqual(['password', true])

        fireEvent.click(screen.getByRole('button', { name: LABELS.showToken }))
        expect([getInput(LABELS.token).type, getInput(LABELS.token).value]).toEqual(['text', TOKEN])
    })

    test('화면의 주소와 프로필의 주소가 같고 포트가 없으면 443 을 적는다', async () => {
        const onOpenChange = renderDialog({ defaultName: '가족' })
        expect(getInput(LABELS.server).value).toBe('calendar.example.com')

        const { fileNames, type: blobType, read } = await save()
        expect(fileNames).toEqual(['가족.mobileconfig'])
        expect(blobType).toBe(PROFILE_MIME_TYPE)
        expect(['CalDAVHostName', 'CalDAVPort', 'CalDAVPrincipalURL', 'CalDAVUsername', 'CalDAVPassword'].map((key) => read(key))).toEqual([
            ['calendar.example.com'],
            ['443'],
            ['/dav/'],
            ['user'],
            [TOKEN],
        ])
        expect(read('CalDAVUseSSL').map((value) => value?.toLowerCase())).toEqual(['true'])
        expect(read('PayloadDescription')).toEqual(['가족 CalDAV 계정 설정'])
        expect(onOpenChange.mock.calls).toEqual([[false]])
    })

    test('포트와 http 를 그대로 옮기고 설치된 프로필이 기대는 식별자를 지킨다', async () => {
        renderDialog({ caldavUrl: 'http://localhost:9999/dav/user' })
        expect(getInput(LABELS.server).value).toBe('localhost:9999')

        const { read } = await save()
        expect([read('CalDAVHostName'), read('CalDAVPort')]).toEqual([['localhost'], ['9999']])
        expect(read('CalDAVUseSSL').map((value) => value?.toLowerCase())).toEqual(['false'])
        expect(read('PayloadType')).toEqual(['com.apple.caldav.account', 'Configuration'])
        expect(read('PayloadIdentifier').map((value) => value?.split('.').slice(0, 3).join('.'))).toEqual([
            'com.bcalendar.caldav',
            'com.bcalendar.profile',
        ])
        expect(read('PayloadOrganization')).toEqual(['BCalendar'])
    })

    test('이름과 설명의 특수문자가 프로필을 깨뜨리지 않는다', async () => {
        renderDialog()
        type(LABELS.name, ' A & B <"집\'s"> ')
        type(LABELS.description, '</string><true/>')
        const { fileNames, source, read } = await save()

        expect(fileNames).toEqual(['A & B <"집\'s">.mobileconfig'])
        expect(source).toContain('A &amp; B &lt;&quot;집&#39;s&quot;&gt;')
        expect(read('CalDAVAccountDescription')).toEqual(['</string><true/>'])
    })

    test('글자를 조합하는 중의 Enter 로 저장하지 않는다', () => {
        renderDialog()

        expect(fireEvent.keyDown(getInput(LABELS.name), { key: 'Enter', isComposing: true })).toBe(false)
        expect(fireEvent.keyDown(getInput(LABELS.name), { key: 'Enter' })).toBe(true)
    })

    test('취소는 저장하지 않고 닫는다', () => {
        const onOpenChange = renderDialog()
        fireEvent.click(screen.getByRole('button', { name: LABELS.cancel }))

        expect(onOpenChange.mock.calls).toEqual([[false]])
        expect(createObjectUrl).not.toHaveBeenCalled()
    })
})
