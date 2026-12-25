import { describe, expect, test } from 'bun:test'
import { canAcceptComment, canAttachTrip } from '@entities/trip/community/community.role'
import { USER_ROLE } from '@shared/constants/auth'

const AUTHOR_ID = 'author-1'
const OTHER_ID = 'user-2'

const author = { id: AUTHOR_ID, role: USER_ROLE.USER }
const other = { id: OTHER_ID, role: USER_ROLE.USER }
const admin = { id: 'admin-1', role: USER_ROLE.ADMIN }

const qnaPost = { authorId: AUTHOR_ID, boardKind: 'qna' } as const
const freePost = { authorId: AUTHOR_ID, boardKind: 'free' } as const
const answer = { authorId: OTHER_ID, parentId: null, isAccepted: false }

describe('canAcceptComment', () => {
    test('질문 작성자가 남의 최상위 댓글을 채택할 수 있다', () => {
        expect(canAcceptComment(author, qnaPost, answer)).toBe(true)
    })

    test('질문 게시판이 아니면 채택할 수 없다', () => {
        expect(canAcceptComment(author, freePost, answer)).toBe(false)
    })

    test('질문 작성자가 아니면 채택할 수 없다', () => {
        expect(canAcceptComment(other, qnaPost, answer)).toBe(false)
    })

    test('관리자여도 질문 작성자가 아니면 채택할 수 없다', () => {
        expect(canAcceptComment(admin, qnaPost, answer)).toBe(false)
    })

    test('답글은 채택할 수 없다', () => {
        expect(canAcceptComment(author, qnaPost, { ...answer, parentId: 'comment-1' })).toBe(false)
    })

    test('자기 댓글은 채택할 수 없다', () => {
        expect(canAcceptComment(author, qnaPost, { ...answer, authorId: AUTHOR_ID })).toBe(false)
    })

    test('이미 채택된 댓글은 다시 채택할 수 없다', () => {
        expect(canAcceptComment(author, qnaPost, { ...answer, isAccepted: true })).toBe(false)
    })

    test('비로그인은 채택할 수 없다', () => {
        expect(canAcceptComment(null, qnaPost, answer)).toBe(false)
    })
})

describe('canAttachTrip', () => {
    const ownPrivateTrip = { ownerId: AUTHOR_ID, isPublic: false }
    const ownPublicTrip = { ownerId: AUTHOR_ID, isPublic: true }
    const otherPrivateTrip = { ownerId: OTHER_ID, isPublic: false }
    const otherPublicTrip = { ownerId: OTHER_ID, isPublic: true }

    test('본인 소유 비공개 트립도 첨부할 수 있다', () => {
        expect(canAttachTrip(author, ownPrivateTrip)).toBe(true)
    })

    test('남의 공개 트립은 첨부할 수 있다', () => {
        expect(canAttachTrip(author, otherPublicTrip)).toBe(true)
    })

    test('남의 비공개 트립은 첨부할 수 없다', () => {
        expect(canAttachTrip(author, otherPrivateTrip)).toBe(false)
    })

    test('관리자여도 남의 비공개 트립은 첨부할 수 없다', () => {
        expect(canAttachTrip(admin, otherPrivateTrip)).toBe(false)
    })

    test('비로그인은 첨부할 수 없다', () => {
        expect(canAttachTrip(null, ownPublicTrip)).toBe(false)
    })
})
