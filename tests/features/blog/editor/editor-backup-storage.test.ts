import { afterEach, expect, test } from 'bun:test'
import { EDITOR_BACKUP_STORAGE } from '@features/blog/editor/editor-backup-storage'

const VALUES = { title: '제목', description: '본문', categoryId: 1, tagIds: [3], isNotice: false, isHide: false, isComment: true }
const SAVED_AT = '2026-12-25T00:00:00.000Z'
const CREATE_KEY = '5f0c2a52-8a0e-4f3a-9a53-0d7a3c1f2b11'
const NEW_KEY = 'bblog:editor-backup:new'

afterEach(() => {
    EDITOR_BACKUP_STORAGE.remove(null)
    EDITOR_BACKUP_STORAGE.remove(7)
})

test('글마다 다른 키에 저장하고 지운다', () => {
    EDITOR_BACKUP_STORAGE.write(null, { values: VALUES, savedAt: SAVED_AT, createKey: CREATE_KEY })
    EDITOR_BACKUP_STORAGE.write(7, { values: { ...VALUES, title: '일곱' }, savedAt: SAVED_AT })

    expect(JSON.parse(localStorage.getItem(NEW_KEY) ?? '')).toEqual({ values: VALUES, savedAt: SAVED_AT, createKey: CREATE_KEY })
    expect(EDITOR_BACKUP_STORAGE.read(null)?.createKey).toBe(CREATE_KEY)
    expect(EDITOR_BACKUP_STORAGE.read(7)?.values.title).toBe('일곱')

    EDITOR_BACKUP_STORAGE.remove(null)
    expect(EDITOR_BACKUP_STORAGE.read(null)).toBeNull()
    expect(localStorage.getItem('bblog:editor-backup:7')).not.toBeNull()
})

test('키가 없는 옛 백업과 키가 깨진 백업의 입력을 읽는다', () => {
    localStorage.setItem(NEW_KEY, JSON.stringify({ values: VALUES, savedAt: SAVED_AT }))
    expect(EDITOR_BACKUP_STORAGE.read(null)).toEqual({ values: VALUES, savedAt: SAVED_AT })

    localStorage.setItem(NEW_KEY, JSON.stringify({ values: VALUES, savedAt: SAVED_AT, createKey: 'broken' }))
    expect(EDITOR_BACKUP_STORAGE.read(null)?.values).toEqual(VALUES)
})

test.each(['{', '{}', JSON.stringify({ values: { title: 1 }, savedAt: SAVED_AT })])('읽을 수 없는 백업 %s 은 없는 것으로 본다', (raw) => {
    localStorage.setItem(NEW_KEY, raw)
    expect(EDITOR_BACKUP_STORAGE.read(null)).toBeNull()
})

test('저장소가 꽉 차도 화면을 닫기 전까지 복원된다', () => {
    const browserStorage = window.localStorage
    Object.defineProperty(window, 'localStorage', {
        configurable: true,
        value: {
            getItem: () => null,
            removeItem: () => undefined,
            setItem: () => {
                throw new DOMException('full', 'QuotaExceededError')
            },
        },
    })

    try {
        EDITOR_BACKUP_STORAGE.write(null, { values: VALUES, savedAt: SAVED_AT })
        expect(EDITOR_BACKUP_STORAGE.read(null)?.values).toEqual(VALUES)
    } finally {
        Object.defineProperty(window, 'localStorage', { configurable: true, value: browserStorage })
        expect(localStorage.getItem(NEW_KEY)).toBeNull()
    }
})
