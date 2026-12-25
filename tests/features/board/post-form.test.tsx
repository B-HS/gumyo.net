import { afterEach, describe, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import type { PostFormProps, PostFormValues } from '@features/board/post-form'
import { EMPTY_RICH_TEXT_DOCUMENT, isRichTextEmpty, type RichTextDocument } from '@shared/lib/rich-text/rich-text-document'
import { RICH_TEXT_TEST_LABELS } from '@tests/features/rich-text/rich-text-test-labels'
import { FILE_POLICY } from '@tests/support/rich-text-test-policy'

const navigation = await import('next/navigation')
const push = mock()

mock.module('next/navigation', () => ({ ...navigation, useRouter: () => ({ push }) }))

const { PostForm } = await import('@features/board/post-form')

const BODY_ERROR = '본문에 글이나 이미지를 넣어 주세요.'
const BODY_HINT = '이미지는 최대 20장까지 넣을 수 있습니다.'
const SUBMIT_ERROR = '글을 너무 자주 올렸습니다.'
const TITLE_MAX_LENGTH = 10
const LABELS = {
    title: '제목',
    titleRequired: '제목을 입력해 주세요.',
    titleTooLong: '제목은 {max}자 이하로 입력해 주세요.',
    titleCount: '제목 글자 수',
    body: '본문',
    submit: '등록',
    submitting: '저장 중입니다',
    cancel: '취소',
    unsaved: '저장 안 된 변경',
    leave: { title: '작성 중인 내용을 버릴까요?', description: '저장하지 않은 내용은 사라집니다.', confirm: '버리고 나가기', cancel: '계속 작성' },
} as const satisfies PostFormProps['labels']
const KIND_FIELD = {
    label: '종류',
    items: [
        { value: 'general', label: '일반' },
        { value: 'notice', label: '공지' },
    ],
}

const createBody = (value: string): RichTextDocument => ({
    type: 'doc',
    content: [{ type: 'paragraph', content: [{ type: 'text', text: value }] }],
})
const NEW_POST: PostFormValues = { title: '', body: EMPTY_RICH_TEXT_DOCUMENT, option: null }
const SAVED_POST: PostFormValues = { title: '저장한 글', body: createBody('본문 글자'), option: null }

const renderForm = async (props: Partial<PostFormProps> = {}) => {
    const onSubmit = mock<PostFormProps['onSubmit']>(async () => false)
    const createElement = (nextProps: Partial<PostFormProps> = {}) => (
        <TooltipProvider>
            <PostForm
                defaultValues={NEW_POST}
                labels={LABELS}
                titleMaxLength={TITLE_MAX_LENGTH}
                validateBody={(body) => (isRichTextEmpty(body) ? BODY_ERROR : null)}
                editor={{ labels: RICH_TEXT_TEST_LABELS, policy: FILE_POLICY, imageUpload: null }}
                cancelHref='/board'
                onSubmit={onSubmit}
                {...props}
                {...nextProps}
            />
        </TooltipProvider>
    )
    const { rerender } = render(createElement())
    await screen.findByRole('toolbar')
    return { onSubmit, update: (nextProps: Partial<PostFormProps>) => rerender(createElement(nextProps)) }
}

const getTitle = () => screen.getByRole<HTMLInputElement>('textbox', { name: LABELS.title })
const getBody = () => screen.getByRole('textbox', { name: LABELS.body })
const getSubmit = () => screen.getByRole<HTMLButtonElement>('button', { name: LABELS.submit })
const fillTitle = (value: string) => act(async () => fireEvent.change(getTitle(), { target: { value } }))
const pasteText = (value: string) =>
    act(async () => {
        const event = Object.assign(new Event('paste', { bubbles: true, cancelable: true }), {
            clipboardData: { files: [], getData: (type: string) => (type === 'text/html' ? `<p>${value}</p>` : '') },
        })
        getBody().dispatchEvent(event)
    })
const pressSubmit = () => act(async () => fireEvent.click(getSubmit()))
const pressCancel = () => {
    const cancel = screen.getByRole('link', { name: LABELS.cancel })
    cancel.addEventListener('click', (event) => event.preventDefault(), { once: true })
    fireEvent.click(cancel)
}
const isAsked = () => screen.queryByRole('alertdialog', { name: LABELS.leave.title }) !== null

afterEach(() => push.mockClear())

describe('PostForm', () => {
    test('새 글은 본문을 쓰면 등록이 켜지고 제목이 비면 문장으로 막는다', async () => {
        const { onSubmit } = await renderForm()
        expect(getSubmit().disabled).toBe(true)

        await pasteText('첫 문장')
        expect(getSubmit().disabled).toBe(false)

        await pressSubmit()
        const errorId = getTitle().getAttribute('aria-describedby') ?? ''
        expect([getTitle().getAttribute('aria-invalid'), document.getElementById(errorId)?.textContent]).toEqual(['true', LABELS.titleRequired])
        expect(onSubmit).not.toHaveBeenCalled()

        await fillTitle(' 새 글 ')
        await pressSubmit()
        expect(onSubmit.mock.calls).toEqual([[{ title: '새 글', body: createBody('첫 문장'), option: null }]])
    })

    test('고치는 글은 바뀐 것이 있을 때만 저장이 켜진다', async () => {
        await renderForm({ defaultValues: SAVED_POST })
        const readStatus = () => screen.queryByText(LABELS.unsaved) !== null
        expect([getSubmit().disabled, readStatus()]).toEqual([true, false])

        await fillTitle('바꾼 글')
        expect([getSubmit().disabled, readStatus()]).toEqual([false, true])

        await fillTitle(SAVED_POST.title)
        expect([getSubmit().disabled, readStatus()]).toEqual([true, false])
    })

    test('빈 본문의 오류와 안내가 편집기에 이어진다', async () => {
        await renderForm({ defaultValues: { ...SAVED_POST, body: createBody(' ') }, bodyHint: BODY_HINT })
        const readDescription = () =>
            (getBody().getAttribute('aria-describedby') ?? '').split(' ').map((id) => document.getElementById(id)?.textContent)
        expect(readDescription()).toEqual([BODY_HINT])

        await fillTitle('바꾼 글')
        await act(async () => {
            const form = getTitle().closest('form')
            if (form) fireEvent.submit(form)
        })
        await waitFor(() => expect(readDescription()).toEqual([BODY_HINT, BODY_ERROR]))
        expect(getBody().getAttribute('aria-invalid')).toBe('true')
    })

    test.each([
        [true, true],
        [undefined, false],
    ])('shouldFocusInvalidBody 가 %p 이면 빈 본문으로 저장할 때 본문에 초점이 가는지는 %p 다', async (shouldFocusInvalidBody, isFocused) => {
        await renderForm({ defaultValues: { ...SAVED_POST, body: createBody(' ') }, shouldFocusInvalidBody })
        await fillTitle('바꾼 글')
        await act(async () => {
            const form = getTitle().closest('form')
            if (form) fireEvent.submit(form)
        })
        await waitFor(() => expect(getBody().getAttribute('aria-invalid')).toBe('true'))
        await act(async () => Bun.sleep(50))

        expect(document.activeElement === getBody()).toBe(isFocused)
    })

    test('저장하는 동안과 저장한 뒤에는 모두 잠기고 떠날 때 묻지 않는다', async () => {
        const { promise, resolve } = Promise.withResolvers<boolean>()
        const onSubmit = mock(() => promise)
        await renderForm({ defaultValues: { ...SAVED_POST, option: 'general' }, optionField: KIND_FIELD, onSubmit })
        const readLock = () => [
            getTitle().readOnly,
            screen.getByRole<HTMLButtonElement>('radio', { name: '일반' }).disabled,
            getBody().getAttribute('contenteditable'),
            getSubmit().getAttribute('aria-disabled'),
        ]
        await fillTitle('바꾼 글')
        await pressSubmit()
        await waitFor(() => expect(readLock()).toEqual([true, true, 'false', 'true']))
        expect(screen.getByText(LABELS.submitting)).toBeDefined()

        await act(async () => resolve(true))
        expect(readLock()).toEqual([true, true, 'false', 'true'])
        await pressSubmit()
        await act(async () => getTitle().form?.requestSubmit())
        expect(onSubmit).toHaveBeenCalledTimes(1)

        pressCancel()
        expect(isAsked()).toBe(false)
    })

    test('실패하면 잠금이 풀리고 서버 오류가 폼 안에 남는다', async () => {
        const { update } = await renderForm({ defaultValues: SAVED_POST })
        await fillTitle('바꾼 글')
        await pressSubmit()
        update({ submitError: SUBMIT_ERROR })

        expect([getTitle().readOnly, getSubmit().disabled, getTitle().value]).toEqual([false, false, '바꾼 글'])
        expect(screen.getByRole('alert').textContent).toBe(SUBMIT_ERROR)
    })

    test('이미지를 올리는 동안에는 제출하지 않는다', async () => {
        const imageUpload = { mimeTypes: [], maxBytes: 1, isUploading: true, upload: async () => null, onReject: () => undefined }
        const { onSubmit } = await renderForm({
            defaultValues: SAVED_POST,
            editor: { labels: RICH_TEXT_TEST_LABELS, policy: FILE_POLICY, imageUpload },
        })
        await fillTitle('바꾼 글')
        expect(getSubmit().disabled).toBe(true)

        await act(async () => {
            const form = getTitle().closest('form')
            if (form) fireEvent.submit(form)
        })
        expect(onSubmit).not.toHaveBeenCalled()
    })

    test('링크 입력의 Enter 는 글을 제출하지 않는다', async () => {
        const { link } = RICH_TEXT_TEST_LABELS
        const { onSubmit } = await renderForm({ defaultValues: SAVED_POST })
        await fillTitle('바꾼 글')
        await act(async () => fireEvent.click(screen.getByRole('button', { name: link.trigger })))
        const field = screen.getByRole('textbox', { name: link.field })
        fireEvent.change(field, { target: { value: 'https://example.com' } })
        await act(async () => fireEvent.keyDown(field, { key: 'Enter' }))

        expect(getBody().querySelector('a')?.getAttribute('href')).toBe('https://example.com')
        expect(onSubmit).not.toHaveBeenCalled()
    })

    test('바뀐 것이 있으면 취소할 때 묻는다', async () => {
        await renderForm()
        pressCancel()
        expect(isAsked()).toBe(false)

        await fillTitle('쓰던 글')
        pressCancel()
        expect(isAsked()).toBe(true)

        fireEvent.click(screen.getByRole('button', { name: LABELS.leave.confirm }))
        expect(push.mock.calls).toEqual([['/board']])
    })

    test('제목 글자 수를 보이고 넘으면 한도를 채운 문장으로 막는다', async () => {
        const { onSubmit } = await renderForm({ defaultValues: SAVED_POST })
        await fillTitle('가'.repeat(TITLE_MAX_LENGTH + 1))
        expect(screen.getByText(LABELS.titleCount).parentElement?.textContent).toBe('제목 글자 수11 / 10')

        await pressSubmit()
        expect(screen.getByRole('alert').textContent).toBe('제목은 10자 이하로 입력해 주세요.')
        expect(onSubmit).not.toHaveBeenCalled()
    })
})

describe('글의 추가 선택', () => {
    test('몇 개뿐인 값은 나란한 버튼으로 고른다', async () => {
        const { onSubmit } = await renderForm({ defaultValues: { ...SAVED_POST, option: 'general' }, optionField: KIND_FIELD })
        expect(screen.getByRole('radiogroup', { name: KIND_FIELD.label }).children).toHaveLength(KIND_FIELD.items.length)

        await act(async () => fireEvent.click(screen.getByRole('radio', { name: '공지' })))
        await pressSubmit()
        expect(onSubmit.mock.lastCall?.[0].option).toBe('notice')
    })

    test('값이 셋 이상이면 선택 상자로 고른다', async () => {
        const optionField = { ...KIND_FIELD, items: [...KIND_FIELD.items, { value: 'question', label: '질문' }] }
        const { onSubmit } = await renderForm({ defaultValues: { ...SAVED_POST, option: 'general' }, optionField })
        const select = screen.getByRole<HTMLSelectElement>('combobox', { name: KIND_FIELD.label })
        expect([screen.queryByRole('radiogroup'), select.value]).toEqual([null, 'general'])

        await act(async () => fireEvent.change(select, { target: { value: 'question' } }))
        await pressSubmit()
        expect(onSubmit.mock.lastCall?.[0].option).toBe('question')
    })

    test('저장하는 동안 선택 상자도 잠긴다', async () => {
        const optionField = { ...KIND_FIELD, items: [...KIND_FIELD.items, { value: 'question', label: '질문' }] }
        const { promise } = Promise.withResolvers<boolean>()
        await renderForm({ defaultValues: { ...SAVED_POST, option: 'general' }, optionField, onSubmit: () => promise })
        const select = screen.getByRole<HTMLSelectElement>('combobox', { name: KIND_FIELD.label })
        await fillTitle('바꾼 글')
        expect(select.disabled).toBe(false)

        await pressSubmit()
        await waitFor(() => expect(select.disabled).toBe(true))
    })

    test('비울 수 있는 값은 선택 상자이고 고르지 않으면 null 이다', async () => {
        const items = [
            { value: null, label: '연결 안 함' },
            { value: 'trip-1', label: '교토 여행' },
        ]
        const { onSubmit } = await renderForm({ defaultValues: { ...SAVED_POST, option: 'trip-1' }, optionField: { label: '여행', items } })
        const select = screen.getByRole<HTMLSelectElement>('combobox', { name: '여행' })
        expect(select.value).toBe('trip-1')

        await act(async () => fireEvent.change(select, { target: { value: select.options[0]?.value } }))
        await pressSubmit()
        expect(onSubmit.mock.lastCall?.[0].option).toBeNull()
    })
})
