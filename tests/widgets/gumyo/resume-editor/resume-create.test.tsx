import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { createEmptyResumeContent } from '@entities/gumyo/resume-document/resume-content.schema'
import type { ResumeType } from '@entities/japanese-resume/own-resume.schema'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createDataResponse, stubHub } from '@tests/support/stub-hub'

const [replace, createResumeAction] = [mock(), mock()]

mock.module('next/navigation', () => ({ ...navigation, useRouter: () => ({ push: mock(), replace }) }))
mock.module('@entities/gumyo/resume-document/resume-document.action', () => ({
    updateResumeAction: mock(),
    deleteResumeAction: mock(),
    createResumeAction,
}))
setUpFakeToast()

const { ResumeCreate } = await import('@widgets/gumyo/resume-editor/resume-create.client')

const TIMESTAMP = '2026-12-25T01:00:00.000Z'
const STORED = {
    id: 3,
    userId: 'user-1',
    type: 'cv',
    title: '예전 경력',
    isPublic: false,
    isShownOnSite: false,
    createdAt: TIMESTAMP,
    updatedAt: TIMESTAMP,
}

beforeEach(() => {
    replace.mockReset()
    createResumeAction.mockReset()
    createResumeAction.mockResolvedValue({ success: true, data: { id: 9 } })
})

afterEach(() => mock.restore())

const openForm = (isSiteOwner = false) => {
    stubHub(({ path }) => {
        if (path.startsWith('/api/resume/3'))
            return createDataResponse({ ...STORED, revision: '3.1', data: { ...createEmptyResumeContent('cv'), summary: '예전 요약' } })
        const data = path.includes('type=cv') ? [STORED] : []
        return Response.json({ success: true, data, pagination: { page: 1, limit: 50, total: data.length, totalPages: 1 } })
    })
    render(
        <TooltipProvider>
            <ResumeCreate listHref='/manage/resume' isSiteOwner={isSiteOwner} />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(new QueryClient()) },
    )
}

const getJson = () => screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'JSON', hidden: true })
const getType = () => screen.getByRole<HTMLSelectElement>('combobox', { name: '종류', hidden: true })
const type = async (input: HTMLElement, value: string) => act(async () => fireEvent.change(input, { target: { value } }))
const press = async (name: string) => act(async () => fireEvent.click(screen.getByRole('button', { name })))
const confirm = async () => act(async () => fireEvent.click(document.querySelector('[data-slot=confirm-dialog-action]') ?? document.body))
const readContent = (): unknown => JSON.parse(getJson().value)

test('종류를 고르면 빈 틀이 들어가고, 고친 JSON 은 묻고 바꾼다', async () => {
    openForm()
    const chooseType = (value: ResumeType) => type(getType(), value)

    await chooseType('cv')
    expect(readContent()).toEqual(createEmptyResumeContent('cv'))

    await type(getJson(), '{}')
    await chooseType('web')
    expect([getType().value, getJson().value]).toEqual(['cv', '{}'])

    await confirm()
    expect(getType().value).toBe('web')
    expect(readContent()).toEqual(createEmptyResumeContent('web'))
})

test('같은 종류의 이력서에서 내용을 복사한다', async () => {
    openForm()
    await type(getType(), 'cv')
    await act(async () => fireEvent.click(screen.getByRole('combobox', { name: '내 이력서에서 복사' })))
    await act(async () => fireEvent.click(await screen.findByRole('option', { name: '예전 경력' })))

    await waitFor(() => expect(readContent()).toMatchObject({ summary: '예전 요약' }))
})

test('제목이 없으면 알리고, 저장하면 상세로 간다', async () => {
    openForm()
    await type(getType(), 'cv')
    await type(getJson(), JSON.stringify({ ...createEmptyResumeContent('cv'), summary: '요약' }))
    await press('저장')
    await screen.findByText('제목을 입력하세요.')
    expect(createResumeAction).not.toHaveBeenCalled()

    await type(screen.getByRole('textbox', { name: '제목' }), ' 새 경력 ')
    await press('저장')
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/manage/resume/9'))
    expect(createResumeAction.mock.calls).toEqual([
        [{ type: 'cv', title: '새 경력', isPublic: false, data: { ...createEmptyResumeContent('cv'), summary: '요약' } }],
    ])
})

test('사이트에 나올 웹 이력서는 묻고 만든다', async () => {
    openForm(true)
    await type(getType(), 'web')
    await type(screen.getByRole('textbox', { name: '제목' }), '새 웹 이력서')
    await press('저장')
    await screen.findByRole('alertdialog', { name: '이력서 사이트의 내용이 바뀝니다' })
    expect(createResumeAction).not.toHaveBeenCalled()

    await confirm()
    await waitFor(() => expect(createResumeAction).toHaveBeenCalledTimes(1))
})

test('만들지 못하면 입력이 남는다', async () => {
    createResumeAction.mockResolvedValue({ success: false, error: { code: 'NETWORK', message: 'NETWORK', status: 0 } })
    openForm()
    await type(screen.getByRole('textbox', { name: '제목' }), '이력서')
    await press('저장')

    await waitFor(() => expect(screen.getByText('저장 실패')).toBeDefined())
    expect([screen.getByRole<HTMLInputElement>('textbox', { name: '제목' }).value, replace.mock.calls.length]).toEqual(['이력서', 0])
})
