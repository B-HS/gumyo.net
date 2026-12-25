import { expect, test } from 'bun:test'
import { BODY_MAX_LENGTH, TAG_MAX_COUNT, TITLE_MAX_LENGTH } from '@features/blog/editor/editor.constant'
import { EDITOR_DRAFT_SCHEMA } from '@features/blog/editor/editor-draft.schema'
import { EDITOR_ERROR_FALLBACK, EDITOR_ERROR_MESSAGE } from '@features/blog/editor/editor-error-message.constant'
import { EDITOR_FORM_SCHEMA, type EditorFormValues } from '@features/blog/editor/editor-form.schema'
import { EMPTY_EDITOR_VALUES } from '@features/blog/editor/empty-editor-values.constant'
import { getEditorErrorMessage } from '@features/blog/editor/get-editor-error-message'
import { hasEditorContent } from '@features/blog/editor/has-editor-content'
import { isSameEditorValues } from '@features/blog/editor/is-same-editor-values'

const VALUES: EditorFormValues = { title: '제목', description: '본문', categoryId: 1, tagIds: [3], isNotice: false, isHide: false, isComment: true }

test('초안은 비어 있어도 되고 발행에는 제목, 본문, 카테고리가 있어야 한다', () => {
    expect(EDITOR_DRAFT_SCHEMA.safeParse(EMPTY_EDITOR_VALUES).success).toBe(true)

    const { error } = EDITOR_FORM_SCHEMA.safeParse({ ...EMPTY_EDITOR_VALUES, title: ' ', description: '\n' })
    expect(error?.issues.map(({ path }) => path[0])).toEqual(['title', 'description', 'categoryId'])
    expect(EDITOR_FORM_SCHEMA.safeParse(VALUES).success).toBe(true)
})

test('초안도 길이와 태그 수의 상한을 지킨다', () => {
    const { error } = EDITOR_DRAFT_SCHEMA.safeParse({
        ...VALUES,
        title: 'a'.repeat(TITLE_MAX_LENGTH + 1),
        description: 'a'.repeat(BODY_MAX_LENGTH + 1),
        tagIds: Array.from({ length: TAG_MAX_COUNT + 1 }, (_, index) => index + 1),
    })
    expect(error?.issues.map(({ path }) => path[0])).toEqual(['title', 'description', 'tagIds'])
})

test.each<Partial<EditorFormValues>>([
    { title: '다름' },
    { description: '다름' },
    { categoryId: null },
    { tagIds: [] },
    { tagIds: [4] },
    { isNotice: true },
    { isHide: true },
    { isComment: false },
])('%o 가 다르면 다른 값이다', (change) => {
    expect(isSameEditorValues(VALUES, { ...VALUES, tagIds: [...VALUES.tagIds] })).toBe(true)
    expect(isSameEditorValues(VALUES, { ...VALUES, ...change })).toBe(false)
})

test('공백만 있으면 쓴 내용이 없는 것으로 본다', () => {
    expect(hasEditorContent({ title: ' ', description: '\n' })).toBe(false)
    expect(hasEditorContent({ title: '', description: '본문' })).toBe(true)
})

test('문구표에 없는 코드에는 기본 문구를 쓴다', () => {
    expect(getEditorErrorMessage('UNAUTHORIZED')).toBe(EDITOR_ERROR_MESSAGE.UNAUTHORIZED)
    expect(getEditorErrorMessage('SOMETHING_NEW')).toBe(EDITOR_ERROR_FALLBACK)
    expect(getEditorErrorMessage('toString')).toBe(EDITOR_ERROR_FALLBACK)
})
