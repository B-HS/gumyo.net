import { afterEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ImportInput } from '@entities/iidx-rank/eamusement/eamusement.dto'
import { IMPORT_MAX_BODY_BYTES } from '@shared/iidx-rank/constants/eamusement'
import { VIEWER_ID_HEADER } from '@shared/iidx-rank/constants/viewer'
import ko from '@shared/iidx-rank/messages/ko.json'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { mockNextIntl } from '@tests/support/next-intl'
import { createDataResponse, createErrorResponse } from '@tests/support/stub-hub'

const request = mock<(input: RequestInfo | URL, init?: RequestInit) => Promise<Response>>()
const originalFetch = globalThis.fetch

mockNextIntl(ko)
const { showSuccess } = setUpFakeToast()

const { EamusementImportUpload } = await import('@widgets/iidx-rank/eamusement-import/eamusement-import-upload')

const VIEWER_ID = '11111111-1111-4111-8111-111111111111'
const INPUT: ImportInput = {
    version: 2,
    kind: 'iidx-rank-import',
    generatedAt: '2026-10-07T10:05:00.000Z',
    gameVersion: 34,
    style: 0,
    player: null,
    notesRadar: null,
    charts: [],
}
const RESULT = {
    importId: 1,
    channel: 'file',
    importedAt: '2026-10-07T10:05:03.000Z',
    receivedCount: 7,
    matchedCount: 5,
    changedCount: 3,
    changes: [],
    unmatched: [],
}

const renderUpload = () => {
    globalThis.fetch = Object.assign(request, { preconnect: () => undefined })
    render(<EamusementImportUpload viewerId={VIEWER_ID} />, { wrapper: createQueryWrapper(new QueryClient()) })
}

const createFile = (text: string, name = 'records.json') => new File([text], name, { type: 'application/json' })
const selectFile = (file: File) =>
    act(async () => fireEvent.change(screen.getByLabelText(ko.settings.eamusementFileLabel, { selector: 'input' }), { target: { files: [file] } }))
const getSubmit = () => screen.getByRole<HTMLButtonElement>('button', { name: ko.settings.eamusementImportSubmit })
const getSelect = () => screen.getByRole('button', { name: `${ko.settings.eamusementFileLabel} ${ko.settings.eamusementFileSelect}` })

afterEach(() => {
    request.mockReset()
    globalThis.fetch = originalFetch
})

describe('파일로 가져오기', () => {
    test.each([
        ['깨진 JSON', createFile('{'), ko.settings.eamusementFileMalformed],
        ['빈 파일', createFile(''), ko.common.emptyFile],
        ['2MB 초과', createFile(' '.repeat(IMPORT_MAX_BODY_BYTES + 1)), ko.settings.eamusementFileTooLarge.replace('{megabytes}', '2')],
        ['DP 파일', createFile(JSON.stringify({ ...INPUT, style: 1 })), ko.settings.eamusementFileDp],
    ])('%s 은 이유를 버튼에 잇고 보내지 않는다', async (_name, file, message) => {
        renderUpload()
        await selectFile(file)

        const alert = await screen.findByRole('alert')
        expect(alert.textContent).toBe(message)
        expect(getSelect().getAttribute('aria-describedby')?.split(' ')).toContain(alert.id)
        expect(getSubmit().disabled).toBe(true)
        expect(request).not.toHaveBeenCalled()
    })

    test('늦게 읽힌 앞의 파일이 나중에 고른 파일을 덮지 않는다', async () => {
        const { promise, resolve } = Promise.withResolvers<string>()
        const slowFile = Object.assign(createFile('느린 파일', 'slow.json'), { text: () => promise })
        renderUpload()
        await selectFile(slowFile)
        await selectFile(createFile(JSON.stringify(INPUT), 'last.json'))
        await waitFor(() => expect(getSubmit().disabled).toBe(false))
        await act(async () => resolve('{'))

        expect(screen.getByText('last.json')).toBeDefined()
        expect(screen.queryByRole('alert')).toBeNull()
        expect(getSubmit().disabled).toBe(false)
    })

    test('새 파일을 읽는 동안 앞의 파일을 보내지 않는다', async () => {
        renderUpload()
        await selectFile(createFile(JSON.stringify(INPUT)))
        await waitFor(() => expect(getSubmit().disabled).toBe(false))
        await selectFile(Object.assign(createFile('느린 파일'), { text: () => new Promise<string>(() => {}) }))

        expect(getSubmit().disabled).toBe(true)
    })

    test('화면의 사용자로 보내고 결과를 보인다', async () => {
        request.mockImplementation(async () => createDataResponse(RESULT))
        renderUpload()
        await selectFile(createFile(JSON.stringify(INPUT)))
        await waitFor(() => expect(getSubmit().disabled).toBe(false))
        fireEvent.click(getSubmit())

        expect(await screen.findByRole('heading', { name: ko.settings.eamusementResultTitle })).toBeDefined()
        expect(screen.getAllByRole('definition').map(({ textContent }) => textContent)).toEqual(['7', '5', '3'])
        expect(new Headers(request.mock.calls[0]?.[1]?.headers).get(VIEWER_ID_HEADER)).toBe(VIEWER_ID)
        expect(showSuccess.mock.calls).toEqual([[ko.settings.eamusementImportSuccess]])
        expect(await screen.findByText(ko.settings.eamusementFileNone)).toBeDefined()
    })

    test('10초 안에 다시 보내면 이유를 보이고 고른 파일을 남긴다', async () => {
        request.mockImplementation(async () => createErrorResponse(429, 'IMPORT_COOLDOWN', '잠시 뒤'))
        renderUpload()
        await selectFile(createFile(JSON.stringify(INPUT)))
        await waitFor(() => expect(getSubmit().disabled).toBe(false))
        fireEvent.click(getSubmit())

        expect((await screen.findByRole('alert')).textContent).toBe(ko.settings.eamusementImportCooldown.replace('{seconds}', '10'))
        expect(screen.getByText('records.json')).toBeDefined()
        expect(getSubmit().disabled).toBe(false)
    })
})
