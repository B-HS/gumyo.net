import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { createEmptyCareerHistory, createEmptyJapaneseResume } from '@entities/japanese-resume/japanese-resume-content.schema'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createDataResponse, stubHub } from '@tests/support/stub-hub'

const push = mock()
mock.module('next/navigation', () => ({ ...navigation, useRouter: () => ({ push }) }))
setUpFakeToast()

const { DocumentCreate } = await import('@widgets/rirekisyo/document-create/document-create.client')

const TODAY = new Date(2026, 11, 25)

const openForm = () => render(<DocumentCreate today={TODAY} />, { wrapper: createQueryWrapper(new QueryClient()) })
const type = async (input: HTMLElement, value: string) => act(async () => fireEvent.change(input, { target: { value } }))
const press = async (name: string) => act(async () => fireEvent.click(screen.getByRole('button', { name })))
const chooseType = async (name: string) => act(async () => fireEvent.mouseDown(screen.getByRole('tab', { name })))
const getTitle = () => screen.getByRole<HTMLInputElement>('textbox', { name: 'タイトル' })

beforeEach(() => push.mockClear())

afterEach(() => mock.restore())

test('履歴書를 만들면 작성일을 오늘로 넣고 그 문서로 간다', async () => {
    const calls = stubHub(() => createDataResponse({ id: 9 }))
    openForm()

    await type(getTitle(), '新しい書類')
    await press('作成する')
    await waitFor(() => expect(push).toHaveBeenCalledWith('/resume/9'))

    const data = { ...createEmptyJapaneseResume(), creation_year: '令和8', creation_month: '12', creation_day: '25' }
    expect(calls.map(({ method, body }) => ({ method, body }))).toEqual([
        { method: 'POST', body: { type: 'resume', title: '新しい書類', isPublic: false, data } },
    ])
})

test('종류를 바꿔도 입력이 남고 고른 종류만 저장한다', async () => {
    const calls = stubHub(() => createDataResponse({ id: 9 }))
    openForm()

    await type(getTitle(), '経歴')
    await type(screen.getByRole('textbox', { name: '氏名' }), '見本 花子')
    await chooseType('職務経歴書')
    await type(screen.getByRole('textbox', { name: '職務要約' }), '要約')
    await chooseType('履歴書')
    expect(screen.getByRole<HTMLInputElement>('textbox', { name: '氏名' }).value).toBe('見本 花子')

    await chooseType('職務経歴書')
    await press('作成する')
    await waitFor(() => expect(calls).toHaveLength(1))
    expect(calls[0]?.body).toEqual({ type: 'cv', title: '経歴', isPublic: false, data: { ...createEmptyCareerHistory(), summary: '要約' } })
})

test('생년월일은 다 입력한 해만 연호로 저장한다', async () => {
    openForm()
    const birthday = screen.getByLabelText<HTMLInputElement>('生年月日（西暦）')

    await type(birthday, '1995-04-10')
    expect(screen.getByText(/^平成7年4月10日生/)).toBeDefined()

    await type(birthday, '0019-04-10')
    expect(birthday.value).toBe('0019-04-10')
    expect(screen.getByText(/^平成7年4月10日生/)).toBeDefined()

    await act(async () => fireEvent.blur(birthday))
    expect(birthday.value).toBe('1995-04-10')
})
