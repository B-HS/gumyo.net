import { expect, test } from 'bun:test'
import type { PostEditorResponse } from '@entities/post/post-admin.schema'
import { createEditorSnapshot } from '@features/blog/editor/create-editor-snapshot'
import { EMPTY_EDITOR_VALUES } from '@features/blog/editor/empty-editor-values.constant'
import { POST_DETAIL } from '@tests/support/post-fixture'

const POST = { ...POST_DETAIL, categoryId: 1, categoryName: '개발' }
const DRAFT_IMAGE = { url: 'https://image.test/b.webp', width: 320, height: 200 }
const DRAFT: NonNullable<PostEditorResponse['draft']> = {
    title: '고친 제목',
    description: '고친 본문',
    categoryId: 9,
    tagIds: [3, 5],
    isNotice: true,
    isHide: true,
    isComment: false,
    savedAt: '2026-12-25T01:00:00.000Z',
    revision: 2,
    baseRevision: 1,
    isStale: false,
    categoryName: '숨긴 분류',
    tags: [
        { tagId: 3, tag: 'bun' },
        { tagId: 5, tag: 'zod' },
    ],
    images: [DRAFT_IMAGE],
    readingMinutes: 4,
}

test('새 글은 빈 값으로 시작한다', () => {
    const { saved, values, publicValues } = createEditorSnapshot(null)

    expect(saved).toMatchObject({ postId: null, status: 'unsaved', revision: null })
    expect(values).toEqual(EMPTY_EDITOR_VALUES)
    expect(publicValues).toBeNull()
})

test('작업본이 있으면 작업본의 값과 그림을 열고 두 글의 카테고리와 태그 이름을 모두 준다', () => {
    const snapshot = createEditorSnapshot({ post: POST, draft: DRAFT, revision: '1.2' })

    expect(snapshot.values).toMatchObject({ title: '고친 제목', categoryId: 9, tagIds: [3, 5], isHide: true, isComment: false })
    expect(snapshot.publicValues).toMatchObject({ title: '첫 글', categoryId: 1, tagIds: [3], isHide: false })
    expect(snapshot.saved).toMatchObject({ revision: '1.2', hasDraft: true, draftSavedAt: DRAFT.savedAt, isPublicHidden: false })
    expect(snapshot.categoryRefs).toEqual([
        { categoryId: 1, category: '개발' },
        { categoryId: 9, category: '숨긴 분류' },
    ])
    expect(snapshot.tagRefs).toEqual([
        { tagId: 3, tag: 'bun' },
        { tagId: 5, tag: 'zod' },
    ])
    expect(snapshot.bodyImages).toEqual([DRAFT_IMAGE])
})

test('낡은 작업본은 공지, 숨김, 댓글 설정을 공개 글에서 가져온다', () => {
    const snapshot = createEditorSnapshot({ post: POST, draft: { ...DRAFT, isStale: true }, revision: '3.2' })

    expect(snapshot.isDraftStale).toBe(true)
    expect(snapshot.values).toMatchObject({ title: '고친 제목', isNotice: false, isHide: false, isComment: true })
})

test('작업본이 없거나 옛 hub 의 작업본이면 공개 글의 그림을 쓴다', () => {
    const oldDraft = { ...DRAFT, images: undefined, tags: undefined, categoryName: undefined }

    expect(createEditorSnapshot({ post: POST, draft: null, revision: '1.0' })).toMatchObject({ values: { title: '첫 글' }, bodyImages: POST.images })
    expect(createEditorSnapshot({ post: POST, draft: oldDraft, revision: '1.2' })).toMatchObject({ bodyImages: POST.images, tagRefs: POST.tags })
})
