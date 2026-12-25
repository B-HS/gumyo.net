import { expect, test } from 'bun:test'
import { selectPostPreviewKind } from '@features/blog/post-detail/select-post-preview-kind'

test.each([
    [{ status: 'draft', isHide: true }, false, 'draft'],
    [{ status: 'scheduled', isHide: true }, false, 'scheduled'],
    [{ status: 'published', isHide: true }, true, 'revising'],
    [{ status: 'published', isHide: true }, false, 'hidden'],
    [{ status: 'published', isHide: false }, false, null],
] as const)('%j, 작업본 %p 이면 %p 이다', (post, hasWorkingCopy, kind) => {
    expect(selectPostPreviewKind(post, hasWorkingCopy)).toBe(kind)
})
