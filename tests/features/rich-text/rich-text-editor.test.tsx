import { afterAll, beforeAll, describe, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import type { RichTextImageUpload } from '@features/rich-text/rich-text-editor.type'
import { RichTextEditor, type RichTextEditorProps } from '@features/rich-text/rich-text-editor'
import { EMPTY_RICH_TEXT_DOCUMENT, getRichTextImageSources, type RichTextDocument } from '@shared/lib/rich-text/rich-text-document'
import { FILE_POLICY, WEB_POLICY } from '@tests/support/rich-text-test-policy'
import { RICH_TEXT_TEST_LABELS } from '@tests/features/rich-text/rich-text-test-labels'

const EDITOR_LABEL = '본문'
const UPLOADED_URL = 'https://cdn.example.com/photo.jpg'
const YOUTUBE_URL = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'
const LINK_URL = 'HTTPS://example.com'
const MAX_BYTES = 100

const { actions, link, youtube, imageAlt } = RICH_TEXT_TEST_LABELS

const text = (value: string, marks?: RichTextDocument['marks']): RichTextDocument => ({ type: 'text', text: value, ...(marks && { marks }) })
const createDocument = (...content: RichTextDocument[]): RichTextDocument => ({ type: 'doc', content })
const createFile = (name = 'photo.jpg', type = 'image/jpeg', size = 1) => new File(['x'.repeat(size)], name, { type })

const createUpload = (options: Partial<RichTextImageUpload> = {}) => ({
    mimeTypes: ['image/jpeg', 'image/png'],
    maxBytes: MAX_BYTES,
    isUploading: false,
    upload: mock<RichTextImageUpload['upload']>(async () => UPLOADED_URL),
    onReject: mock<RichTextImageUpload['onReject']>(),
    ...options,
})

const renderEditor = async (props: Partial<RichTextEditorProps> = {}) => {
    const onChange = mock<RichTextEditorProps['onChange']>()
    const createElement = (nextProps: Partial<RichTextEditorProps> = {}) => (
        <TooltipProvider>
            <RichTextEditor
                content={EMPTY_RICH_TEXT_DOCUMENT}
                label={EDITOR_LABEL}
                labels={RICH_TEXT_TEST_LABELS}
                policy={WEB_POLICY}
                imageUpload={createUpload()}
                onChange={onChange}
                {...props}
                {...nextProps}
            />
        </TooltipProvider>
    )
    const { container, rerender, unmount } = render(createElement())
    await screen.findByRole('toolbar')
    const getDocument = () => onChange.mock.lastCall?.[0]

    return { container, onChange, getDocument, unmount, update: (nextProps: Partial<RichTextEditorProps>) => rerender(createElement(nextProps)) }
}

const getButton = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name })
const getBody = () => screen.getByRole('textbox', { name: EDITOR_LABEL })
const readBlocks = (document: RichTextDocument | undefined) =>
    (document?.content ?? []).map(({ type, attrs, content }) => attrs?.alt || content?.map((node) => node.text ?? node.type).join() || type)
const press = (name: string) => act(async () => fireEvent.click(getButton(name)))
const fill = (name: string, value: string) => fireEvent.change(screen.getByRole('textbox', { name }), { target: { value } })
const pickFiles = (container: HTMLElement, files: File[]) =>
    act(async () => {
        const input = container.querySelector('input[type=file]')
        if (input) fireEvent.change(input, { target: { files } })
    })
const paste = ({ files = [], html = '' }: { files?: File[]; html?: string }) =>
    act(async () => {
        const event = Object.assign(new Event('paste', { bubbles: true, cancelable: true }), {
            clipboardData: { files, getData: (type: string) => (type === 'text/html' ? html : '') },
        })
        getBody().dispatchEvent(event)
    })

const dropAfter = (block: Element, files: File[]) =>
    act(async () => {
        const [offsetNode] = block.childNodes
        const caret = { offsetNode, offset: offsetNode?.textContent?.length ?? 0 }
        const event = Object.assign(new Event('drop', { bubbles: true, cancelable: true }), {
            clientX: 0,
            clientY: 0,
            dataTransfer: { files, types: ['Files'], getData: () => '' },
        })
        Object.assign(document, { caretPositionFromPoint: () => caret, elementFromPoint: () => block })
        getBody().dispatchEvent(event)
        Reflect.deleteProperty(document, 'caretPositionFromPoint')
        Reflect.deleteProperty(document, 'elementFromPoint')
    })

const blockSynchronousSelectionChange = (event: Event) => event.stopImmediatePropagation()

beforeAll(() => window.addEventListener('selectionchange', blockSynchronousSelectionChange, { capture: true }))

afterAll(() => window.removeEventListener('selectionchange', blockSynchronousSelectionChange, { capture: true }))

describe('RichTextEditor', () => {
    test('준비되기 전에는 불러오는 중이라고 읽히는 자리와 안내가 있다', () => {
        const container = document.createElement('div')
        container.innerHTML = renderToStaticMarkup(
            <RichTextEditor
                content={EMPTY_RICH_TEXT_DOCUMENT}
                label={EDITOR_LABEL}
                labels={RICH_TEXT_TEST_LABELS}
                policy={WEB_POLICY}
                imageUpload={null}
                note={<p>안내</p>}
                onChange={mock()}
            />,
        )

        expect(container.querySelector('[role=status][aria-busy=true]')?.getAttribute('aria-label')).toBe(RICH_TEXT_TEST_LABELS.loading)
        expect(container.textContent).toBe('안내')
    })

    test('본문에 이름, 오류, 안내와 본문 스타일이 붙고 바뀌면 따라간다', async () => {
        const { update } = await renderEditor()
        const readAttributes = () =>
            ['aria-invalid', 'aria-describedby', 'aria-readonly', 'contenteditable'].map((name) => getBody().getAttribute(name))

        expect(getBody().className).toContain('prose-body')
        expect(readAttributes()).toEqual(['false', null, 'false', 'true'])

        update({ isInvalid: true, isDisabled: true, describedBy: 'hint error' })
        await waitFor(() => expect(readAttributes()).toEqual(['true', 'hint error', 'true', 'false']))
    })

    test('버튼은 스키마에 있는 서식만큼 있다', async () => {
        const { unmount } = await renderEditor()
        const getNames = () => screen.getAllByRole('button').map((button) => button.getAttribute('aria-label'))

        expect(getNames()).toEqual([
            ...Object.values(actions).filter((label) => label !== actions.underline),
            imageAlt.trigger,
            youtube.trigger,
            link.trigger,
            RICH_TEXT_TEST_LABELS.image,
        ])

        unmount()
        await renderEditor({ policy: FILE_POLICY })
        expect([getNames().includes(actions.underline), getNames().includes(youtube.trigger)]).toEqual([true, false])
    })

    test('쓸 수 없는 서식은 막혀 있다', async () => {
        await renderEditor({ content: createDocument({ type: 'codeBlock', content: [text('코드')] }) })
        const isDisabled = (name: string) => getButton(name).disabled

        expect([actions.undo, actions.redo, actions.bold, actions.unlink, imageAlt.trigger, link.trigger].map(isDisabled)).toEqual(
            Array(6).fill(true),
        )
        expect([actions.codeBlock, youtube.trigger].map(isDisabled)).toEqual([false, false])
    })

    test('잠그면 모든 버튼이 막힌다', async () => {
        await renderEditor({ isDisabled: true })

        expect(screen.getAllByRole<HTMLButtonElement>('button').every(({ disabled }) => disabled)).toBe(true)
    })

    test('켜진 서식은 눌린 상태로 알리고 켜고 끄지 않는 버튼에는 그 상태가 없다', async () => {
        const { getDocument } = await renderEditor({
            content: createDocument({ type: 'paragraph', content: [text('굵은 글자', [{ type: 'bold' }])] }),
        })
        const isPressed = (name: string) => getButton(name).getAttribute('aria-pressed')

        expect([actions.bold, actions.italic, actions.undo].map(isPressed)).toEqual(['true', 'false', null])

        await press(actions.headingLarge)
        expect(isPressed(actions.headingLarge)).toBe('true')
        expect(getDocument()?.content?.[0]?.attrs).toEqual({ level: 2 })
        expect(getButton(actions.undo).disabled).toBe(false)
    })

    test('제목은 본문 출력과 같은 태그와 단계로 보이고 저장되는 단계는 그대로다', async () => {
        const heading = { type: 'heading', attrs: { level: 3 }, content: [text('제목')] }
        const { getDocument } = await renderEditor({ policy: FILE_POLICY, content: createDocument(heading) })
        expect(getBody().querySelector('h4')?.dataset.level).toBe('3')

        await press(actions.headingLarge)
        expect(getBody().querySelector('h3')?.dataset.level).toBe('2')
        expect(getDocument()?.content?.[0]?.attrs?.level).toBe(2)
    })

    test('초점만 옮기면 바뀐 것이 없다', async () => {
        const quote = { type: 'blockquote', content: [{ type: 'paragraph', content: [text('인용')] }] }
        const { onChange } = await renderEditor({ content: createDocument(quote) })
        await act(async () => {
            getBody().focus()
            fireEvent.focus(getBody())
        })

        expect(getBody().children).toHaveLength(2)
        expect(onChange).not.toHaveBeenCalled()
    })

    test('onChange 는 프로토타입이 있는 문서를 넘긴다', async () => {
        const { getDocument } = await renderEditor()
        await press(actions.headingLarge)

        expect(Object.getPrototypeOf(getDocument()?.content?.[0]?.attrs)).toBe(Object.prototype)
    })
})

describe('이미지', () => {
    test('저장소가 없으면 버튼이 막히고 이유를 툴팁으로 알린다', async () => {
        const { container } = await renderEditor({ imageUpload: null })
        const button = getButton(RICH_TEXT_TEST_LABELS.image)
        expect([button.disabled, button.getAttribute('aria-disabled')]).toEqual([false, 'true'])
        expect(container.querySelector<HTMLInputElement>('input[type=file]')?.disabled).toBe(true)

        await act(async () => button.focus())
        expect(screen.getByRole('tooltip').textContent).toBe(RICH_TEXT_TEST_LABELS.uploadDisabled)
    })

    test('올리는 중에는 버튼이 막히고 본문 아래에 알린다', async () => {
        const { update } = await renderEditor()
        const readStatus = () => screen.getByRole('status').textContent
        expect(readStatus()).toBe('')

        update({ imageUpload: createUpload({ isUploading: true }) })
        expect(readStatus()).toBe(RICH_TEXT_TEST_LABELS.uploading)
        expect(getButton(RICH_TEXT_TEST_LABELS.image).getAttribute('aria-busy')).toBe('true')
    })

    test('고른 파일을 차례로 올리고 마지막 그림의 대체 텍스트를 묻는다', async () => {
        const sources = ['https://cdn.example.com/1.jpg', 'https://cdn.example.com/2.jpg']
        const upload = mock<RichTextImageUpload['upload']>(async ({ name }) => sources[Number(name)] ?? null)
        const { container, getDocument } = await renderEditor({ imageUpload: createUpload({ upload }) })
        await pickFiles(container, [createFile('0'), createFile('1')])

        expect(getRichTextImageSources(getDocument())).toEqual(sources)
        const field = await screen.findByRole<HTMLInputElement>('textbox', { name: imageAlt.field })
        expect([field.value, field.maxLength]).toEqual(['', 200])
        expect(document.getElementById(field.getAttribute('aria-describedby') ?? '')?.textContent).toBe('최대 200자입니다.')

        fill(imageAlt.field, ' 강둑길 ')
        await press(imageAlt.apply)
        expect(screen.queryAllByRole('dialog')).toHaveLength(0)
        expect(
            getDocument()
                ?.content?.filter(({ type }) => type === 'image')
                .map(({ attrs }) => attrs?.alt),
        ).toEqual(['', '강둑길'])
    })

    test('따로 올린 그림이 모두 남고 대체 텍스트도 그대로다', async () => {
        const { container, getDocument } = await renderEditor()
        await paste({ html: '<p>소개</p>' })
        for (const alt of ['하나', '둘', '셋']) {
            await pickFiles(container, [createFile()])
            fill(imageAlt.field, alt)
            await press(imageAlt.apply)
        }

        expect(readBlocks(getDocument())).toEqual(['소개', '하나', '둘', '셋', 'paragraph'])
    })

    test('올리지 못하면 본문이 바뀌지 않는다', async () => {
        const imageUpload = createUpload({ upload: mock(async () => null) })
        const { container, onChange } = await renderEditor({ imageUpload })
        await pickFiles(container, [createFile()])

        expect(imageUpload.upload).toHaveBeenCalledTimes(1)
        expect([onChange.mock.calls.length, getBody().querySelectorAll('img[src]').length]).toEqual([0, 0])
        expect(screen.queryByRole('textbox', { name: imageAlt.field })).toBeNull()
    })

    test('형식, 크기, 수를 넘으면 올리지 않고 이유를 알린다', async () => {
        const onReject = mock<RichTextImageUpload['onReject']>()
        const imageUpload = createUpload({ onReject })
        const images = Array.from({ length: 2 }, () => ({ type: 'image', attrs: { src: UPLOADED_URL } }))
        const { container } = await renderEditor({ imageUpload, policy: { ...WEB_POLICY, maxImages: 2 }, content: createDocument(...images) })
        await pickFiles(container, [createFile('a.svg', 'image/svg+xml'), createFile('b.jpg', 'image/jpeg', MAX_BYTES + 1), createFile()])

        expect(onReject.mock.calls).toEqual([['type'], ['size'], ['count']])
        expect(imageUpload.upload).not.toHaveBeenCalled()
    })

    test('붙여넣은 그림 파일은 올리고, 글자와 함께 온 파일은 올리지 않는다', async () => {
        const imageUpload = createUpload()
        const { getDocument } = await renderEditor({ imageUpload })
        await paste({ files: [createFile()], html: '<p>표의 글자</p>' })
        expect(imageUpload.upload).not.toHaveBeenCalled()
        expect(getBody().textContent).toContain('표의 글자')

        await paste({ files: [createFile()] })
        expect(imageUpload.upload).toHaveBeenCalledTimes(1)
        expect(getRichTextImageSources(getDocument())).toEqual([UPLOADED_URL])
    })

    test('붙여넣은 HTML 에 남길 것이 없으면 함께 온 그림 파일을 올린다', async () => {
        const imageUpload = createUpload()
        const { getDocument } = await renderEditor({ imageUpload })
        await paste({ files: [createFile()], html: '<img src="file:///Users/haneul/a.png">' })

        expect(imageUpload.upload).toHaveBeenCalledTimes(1)
        expect(getRichTextImageSources(getDocument())).toEqual([UPLOADED_URL])
    })

    test('끌어 놓은 그림은 커서가 아니라 놓은 자리에 들어간다', async () => {
        const paragraphs = ['앞', '뒤'].map((value) => ({ type: 'paragraph', content: [text(value)] }))
        const { getDocument } = await renderEditor({ content: createDocument(...paragraphs) })
        await dropAfter(getBody().querySelectorAll('p')[1], [createFile()])

        expect(getRichTextImageSources(getDocument())).toEqual([UPLOADED_URL])
        const blocks = readBlocks(getDocument())
        expect(blocks.indexOf('image')).toBeGreaterThan(blocks.indexOf('뒤'))
    })

    test('붙여넣은 HTML 의 그림이 남으면 같은 그림 파일을 또 올리지 않는다', async () => {
        const imageUpload = createUpload()
        const { getDocument } = await renderEditor({ imageUpload })
        await paste({ files: [createFile()], html: '<img src="https://other.example.com/a.png">' })

        expect(imageUpload.upload).not.toHaveBeenCalled()
        expect(getRichTextImageSources(getDocument())).toEqual(['https://other.example.com/a.png'])
    })

    test('붙여넣은 그림 뒤에 이어 쓰거나 또 붙여넣어도 앞의 그림이 남는다', async () => {
        const { getDocument } = await renderEditor()
        await paste({ files: [createFile()] })
        await paste({ html: '<p>첫째</p>' })
        await paste({ files: [createFile(), createFile()] })
        await paste({ files: [createFile()] })
        await paste({ html: '<p>둘째</p>' })

        expect(readBlocks(getDocument())).toEqual(['image', '첫째', 'image', 'image', 'image', '둘째'])
    })

    test('붙여넣은 HTML 의 그림 뒤에 이어 써도 그림이 남는다', async () => {
        const { getDocument } = await renderEditor()
        await paste({ html: '<img src="https://other.example.com/a.png" alt="바다">' })
        await paste({ html: '<p>글</p>' })

        expect(readBlocks(getDocument())).toEqual(['바다', '글'])
    })

    test('그림 다음이 문단이 아니면 빈 문단을 만들어 이어 쓴다', async () => {
        const list = { type: 'bulletList', content: [{ type: 'listItem', content: [{ type: 'paragraph', content: [text('항목')] }] }] }
        const { getDocument } = await renderEditor({ content: createDocument({ type: 'paragraph' }, list) })
        await paste({ files: [createFile()] })
        await paste({ html: '<p>글</p>' })

        expect(readBlocks(getDocument())).toEqual(['image', '글', 'listItem', 'paragraph'])
    })

    test('올리는 동안 화면을 떠나도 오류가 없다', async () => {
        const { promise, resolve } = Promise.withResolvers<string | null>()
        const { container, onChange, unmount } = await renderEditor({ imageUpload: createUpload({ upload: () => promise }) })
        await pickFiles(container, [createFile()])
        unmount()
        await act(async () => {
            await Bun.sleep(5)
            resolve(UPLOADED_URL)
            await promise
        })

        expect(onChange).not.toHaveBeenCalled()
    })
})

describe('링크와 유튜브', () => {
    test('http 가 아닌 주소는 거절하고 대문자 주소는 글자로 넣는다', async () => {
        const { getDocument } = await renderEditor()
        await press(link.trigger)
        const dialog = screen.getByRole('dialog', { name: link.title })
        fill(link.field, 'javascript:alert(1)')
        await press(link.apply)

        const field = screen.getByRole('textbox', { name: link.field })
        const describedBy = (field.getAttribute('aria-describedby') ?? '').split(' ').map((id) => document.getElementById(id)?.textContent)
        expect([dialog.isConnected, field.getAttribute('aria-invalid')]).toEqual([true, 'true'])
        expect(describedBy).toEqual([link.description, link.invalid])

        fill(link.field, ` ${LINK_URL} `)
        await press(link.apply)
        expect(screen.queryByRole('dialog')).toBeNull()
        expect(getDocument()?.content?.[0]?.content?.[0]).toMatchObject({ text: LINK_URL, marks: [{ type: 'link', attrs: { href: LINK_URL } }] })
    })

    test('조합 중의 Enter 는 넘기고 확정한 Enter 로 적용한다', async () => {
        const { getDocument } = await renderEditor()
        await press(link.trigger)
        fill(link.field, LINK_URL)
        const field = screen.getByRole('textbox', { name: link.field })
        fireEvent.keyDown(field, { key: 'Enter', isComposing: true })
        fireEvent.keyDown(field, { key: 'Enter', keyCode: 229 })
        expect(getDocument()).toBeUndefined()

        await act(async () => fireEvent.keyDown(field, { key: 'Enter' }))
        expect(getDocument()).toBeDefined()
    })

    test('링크에 커서를 두면 지금 주소에서 시작하고 해제할 수 있다', async () => {
        const marks = [{ type: 'link', attrs: { href: 'https://example.com/old' } }]
        const { getDocument } = await renderEditor({ content: createDocument({ type: 'paragraph', content: [text('걸은 길', marks)] }) })
        expect(getButton(link.trigger).getAttribute('aria-pressed')).toBe('true')

        await press(link.trigger)
        expect(screen.getByRole<HTMLInputElement>('textbox', { name: link.field }).value).toBe('https://example.com/old')
        fill(link.field, 'https://example.com/new')
        await press(link.apply)
        expect(getDocument()?.content?.[0]?.content?.[0]).toMatchObject({ text: '걸은 길', marks: [{ attrs: { href: 'https://example.com/new' } }] })

        await press(actions.unlink)
        expect(getDocument()?.content?.[0]?.content).toEqual([text('걸은 길')])
    })

    test('취소하면 본문이 그대로고 다시 열면 처음 값이다', async () => {
        const { onChange } = await renderEditor()
        await press(link.trigger)
        fill(link.field, LINK_URL)
        await press(link.cancel)
        expect([screen.queryByRole('dialog'), onChange.mock.calls.length]).toEqual([null, 0])

        await press(link.trigger)
        expect(screen.getByRole<HTMLInputElement>('textbox', { name: link.field }).value).toBe('')
    })

    test('유튜브 주소가 아니면 거절하고 맞으면 영상을 넣는다', async () => {
        const { getDocument } = await renderEditor()
        await press(youtube.trigger)
        fill(youtube.field, 'https://example.com/watch')
        await press(youtube.apply)
        expect(screen.getByRole('alert').textContent).toBe(youtube.invalid)

        fill(youtube.field, YOUTUBE_URL)
        expect(screen.queryByRole('alert')).toBeNull()
        await press(youtube.apply)
        expect(getDocument()?.content?.find(({ type }) => type === 'youtube')?.attrs).toMatchObject({ src: YOUTUBE_URL, width: 640, height: 360 })
        expect(getBody().querySelector('iframe')?.getAttribute('src')).toContain('youtube-nocookie.com/embed/dQw4w9WgXcQ')
    })

    test('올린 그림이 선택된 채 영상을 넣고 이어 써도 그림과 영상이 남는다', async () => {
        const { container, getDocument } = await renderEditor()
        await pickFiles(container, [createFile()])
        await press(imageAlt.cancel)
        await waitFor(() => expect(document.activeElement?.getAttribute('aria-label')).toBe(imageAlt.trigger))
        await press(youtube.trigger)
        fill(youtube.field, YOUTUBE_URL)
        await press(youtube.apply)
        await paste({ html: '<p>글</p>' })

        expect(readBlocks(getDocument())).toEqual(['image', 'youtube', '글'])
    })
})
