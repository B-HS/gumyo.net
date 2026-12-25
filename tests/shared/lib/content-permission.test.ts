import { describe, expect, test } from 'bun:test'
import { USER_ROLE } from '@shared/constants/auth'
import { canManageContent, isAdminViewer, isAuthor } from '@shared/lib/content-permission'

const AUTHOR_ID = 'author-1'

const author = { id: AUTHOR_ID, role: USER_ROLE.USER }
const other = { id: 'user-2', role: USER_ROLE.USER }
const admin = { id: 'admin-1', role: USER_ROLE.ADMIN }

describe('canManageContent', () => {
    test('작성자와 관리자만 관리한다', () => {
        expect(canManageContent(author, AUTHOR_ID)).toBe(true)
        expect(canManageContent(admin, AUTHOR_ID)).toBe(true)
        expect(canManageContent(other, AUTHOR_ID)).toBe(false)
        expect(canManageContent(null, AUTHOR_ID)).toBe(false)
    })

    test('역할이 없어도 작성자면 관리한다', () => {
        expect(canManageContent({ id: AUTHOR_ID }, AUTHOR_ID)).toBe(true)
        expect(canManageContent({ id: AUTHOR_ID, role: null }, AUTHOR_ID)).toBe(true)
    })
})

describe('isAuthor', () => {
    test('관리자라도 남의 글의 작성자는 아니다', () => {
        expect(isAuthor(author, AUTHOR_ID)).toBe(true)
        expect(isAuthor(admin, AUTHOR_ID)).toBe(false)
        expect(isAuthor(other, AUTHOR_ID)).toBe(false)
        expect(isAuthor(null, AUTHOR_ID)).toBe(false)
    })
})

describe('isAdminViewer', () => {
    test('로그인한 관리자만 참이다', () => {
        expect(isAdminViewer(admin)).toBe(true)
        expect(isAdminViewer(author)).toBe(false)
        expect(isAdminViewer({ id: AUTHOR_ID })).toBe(false)
        expect(isAdminViewer(null)).toBe(false)
    })
})
