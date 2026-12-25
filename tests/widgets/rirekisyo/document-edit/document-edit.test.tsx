import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { z } from 'zod'
import { knownJapaneseResumeSchema } from '@entities/japanese-resume/japanese-resume-content.schema'
import type { JapaneseResumeDocument } from '@entities/japanese-resume/japanese-resume.schema'
import { createCareerHistoryContent, createJapaneseResumeContent, createResumeSummary } from '@tests/support/create-japanese-resume'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

const push = mock()
mock.module('next/navigation', () => ({ ...navigation, useRouter: () => ({ push }) }))
const { showSuccess, showError } = setUpFakeToast()

const { DocumentEdit } = await import('@widgets/rirekisyo/document-edit/document-edit.client')

type ResumeDocument = Extract<JapaneseResumeDocument, { type: 'resume' }>

const updateSchema = z.object({
    title: z.string().optional(),
    isPublic: z.boolean().optional(),
    revision: z.string(),
    data: knownJapaneseResumeSchema,
})

const createResume = (revision: string, data = createJapaneseResumeContent()): ResumeDocument => ({
    ...createResumeSummary(7, 'resume'),
    type: 'resume',
    title: '元の題',
    revision,
    data,
})

const respondWithRevision = (revision: string) => createDataResponse({ success: true, updatedAt: '2026-12-25T01:00:00.000Z', revision })

const getInput = (name: string) => screen.getByRole<HTMLInputElement>('textbox', { name })
const type = async (name: string, value: string) => act(async () => fireEvent.change(getInput(name), { target: { value } }))
const press = async (name: string) => act(async () => fireEvent.click(screen.getByRole('button', { name })))

const setUp = (document: JapaneseResumeDocument) => {
    const wrapper = createQueryWrapper(new QueryClient())
    const { rerender } = render(<DocumentEdit document={document} />, { wrapper })
    return { show: async (next: JapaneseResumeDocument) => act(async () => rerender(<DocumentEdit document={next} />)) }
}

const setUpStore = (document: ResumeDocument) => {
    const hub = { stored: document, lostAnswers: new Array<string>() }
    stubHub(({ method, body }) => {
        const isLost = hub.lostAnswers.includes(method)
        hub.lostAnswers = hub.lostAnswers.filter((name) => name !== method)
        if (isLost && method === 'GET') throw new TypeError('Failed to fetch')
        if (method === 'GET') return createDataResponse(hub.stored)

        const { revision, ...changes } = updateSchema.parse(body)
        if (revision !== hub.stored.revision) return createErrorResponse(409, 'RESUME_CONFLICT', 'hub 의 문장')

        hub.stored = { ...hub.stored, ...changes, revision: `${revision}1` }
        if (isLost) throw new TypeError('Failed to fetch')
        return respondWithRevision(hub.stored.revision)
    })
    return hub
}

beforeEach(() => push.mockClear())

afterEach(() => mock.restore())

test('저장한 뒤 고쳐서 다시 저장하면 새 값과 새 revision 을 보내고, 모르는 칸을 남긴다', async () => {
    const data = { ...createJapaneseResumeContent(), unknown_note: 'keep' }
    const calls = stubHub(() => respondWithRevision(`7.${calls.length + 1}`))
    setUp(createResume('7.1', data))

    await type('氏名', '一回目')
    await press('更新する')
    await waitFor(() => expect(calls).toHaveLength(1))
    await type('氏名', '二回目')
    await press('更新する')
    await waitFor(() => expect(calls).toHaveLength(2))

    expect(calls.map(({ body }) => body)).toEqual([
        { revision: '7.1', data: { ...data, name: '一回目' } },
        { revision: '7.2', data: { ...data, name: '二回目' } },
    ])
})

test('저장하는 동안 입력한 것은 남고 저장하지 않은 것으로 본다', async () => {
    const waiting = Promise.withResolvers<Response>()
    stubHub(() => waiting.promise)
    setUp(createResume('7.1'))

    await type('タイトル', '送った題')
    await press('更新する')
    await type('タイトル', '途中の題')
    await act(async () => waiting.resolve(respondWithRevision('7.2')))
    await waitFor(() => expect(screen.getByRole('button', { name: '更新する' }).getAttribute('aria-busy')).toBeNull())

    const leaving = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(leaving)
    expect([getInput('タイトル').value, leaving.defaultPrevented]).toEqual(['途中の題', true])
})

test('제목은 고쳤을 때만 보내고, 저장하는 동안 고친 것은 다음 저장에 보낸다', async () => {
    const waiting = Promise.withResolvers<Response>()
    const calls = stubHub(() => (calls.length === 1 ? waiting.promise : respondWithRevision(`7.${calls.length + 1}`)))
    setUp(createResume('7.1'))

    await type('氏名', '一回目')
    await press('更新する')
    await type('タイトル', '途中の題')
    await act(async () => waiting.resolve(respondWithRevision('7.2')))
    await waitFor(() => expect(showSuccess).toHaveBeenCalledTimes(1))
    await press('更新する')
    await waitFor(() => expect(showSuccess).toHaveBeenCalledTimes(2))
    await type('タイトル', '別の題')
    await type('タイトル', '途中の題')
    await press('更新する')
    await waitFor(() => expect(showSuccess).toHaveBeenCalledTimes(3))

    const data = { ...createJapaneseResumeContent(), name: '一回目' }
    expect(calls.map(({ body }) => body)).toEqual([
        { revision: '7.1', data },
        { title: '途中の題', revision: '7.2', data },
        { revision: '7.3', data },
    ])
})

test('다른 곳에서 바꾼 공개 설정과 제목을 되돌리지 않고, 저장한 뒤 화면에 보인다', async () => {
    const hub = setUpStore({ ...createResume('7.1'), isPublic: true })
    const { show } = setUp(hub.stored)
    hub.stored = { ...hub.stored, isPublic: false, title: '外の題' }

    await type('氏名', '手元の名前')
    await press('更新する')
    await waitFor(() => expect(showSuccess).toHaveBeenCalledTimes(1))
    await show(hub.stored)

    expect(hub.stored).toMatchObject({ isPublic: false, title: '外の題', data: { name: '手元の名前' } })
    expect(getInput('タイトル').value).toBe('外の題')
})

test.each([
    ['바로 다시 읽어 확인한다', ['PATCH'], [1, 0]],
    ['다시 읽지도 못하면 다음 저장에서 확인한다', ['PATCH', 'GET'], [0, 1]],
])('저장의 응답을 잃어도 이어서 저장한다: %s', async (_, lostAnswers, toastCounts) => {
    const hub = setUpStore(createResume('7.1', { ...createJapaneseResumeContent(), ...{ unknown_note: 'dropped by the hub' } }))
    setUp(hub.stored)
    hub.lostAnswers = lostAnswers

    await type('タイトル', '一回目')
    await press('更新する')
    await waitFor(() => expect([showSuccess, showError].map(({ mock: { calls } }) => calls.length)).toEqual(toastCounts))
    await type('タイトル', '元の題')
    await type('氏名', '二回目')
    await press('更新する')
    await waitFor(() => expect(hub.stored).toMatchObject({ title: '元の題', data: { name: '二回目' } }))

    expect(screen.queryByRole('alertdialog')).toBeNull()
})

test('다른 곳에서 먼저 저장했으면 입력을 남기고, 물어본 뒤에만 덮어쓴다', async () => {
    const hub = setUpStore(createResume('7.1'))
    setUp(hub.stored)
    hub.stored = { ...createResume('7.5', { ...createJapaneseResumeContent(), name: '外の名前' }), isPublic: true }

    await type('氏名', '手元の名前')
    await press('更新する')
    await screen.findByRole('alertdialog')
    await press('入力に戻る')
    expect(getInput('氏名').value).toBe('手元の名前')
    expect(hub.stored.data.name).toBe('外の名前')

    await press('更新する')
    await screen.findByRole('alertdialog')
    await press('上書きする')
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())

    expect(hub.stored).toMatchObject({ isPublic: true, data: { name: '手元の名前' } })
    expect(showError).not.toHaveBeenCalled()
})

test('충돌한 뒤 최신 내용을 읽지 못하면 알리고 입력을 남긴다', async () => {
    stubHub(() => createErrorResponse(409, 'RESUME_CONFLICT', 'hub 의 문장'))
    setUp(createResume('7.1'))

    await type('氏名', '手元の名前')
    await press('更新する')
    await waitFor(() => expect(showError).toHaveBeenCalledTimes(1))

    expect(getInput('氏名').value).toBe('手元の名前')
})

test('새 내용은 입력한 것이 없을 때만 받아들인다', async () => {
    const { show } = setUp(createResume('7.1'))

    await show(createResume('7.2', { ...createJapaneseResumeContent(), name: '外の名前' }))
    expect(getInput('氏名').value).toBe('外の名前')

    await type('氏名', '手元の名前')
    await show(createResume('7.3', { ...createJapaneseResumeContent(), name: '別の名前' }))
    expect(getInput('氏名').value).toBe('手元の名前')
})

test('묶음을 지우면 더하는 버튼에 초점이 가고 남은 것만 저장한다', async () => {
    const calls = stubHub(() => respondWithRevision('8.2'))
    const overview = ['一社', '二社'].map((title) => ({ title, period: '', content: '', tech_stack: '' }))
    setUp({ ...createResumeSummary(8, 'cv'), type: 'cv', revision: '8.1', data: { ...createCareerHistoryContent(), overview } })

    await press('1番目の項目を削除')
    expect(document.activeElement).toBe(screen.getByRole('button', { name: '概要を追加' }))

    await press('更新する')
    await waitFor(() => expect(calls).toHaveLength(1))
    expect(calls[0]?.body).toMatchObject({ data: { overview: [overview[1]] } })
})
