import { expect, test } from 'bun:test'
import { FOLDER_LIMIT, folderMetaFormSchema, folderNoteFormSchema, isFolderId, toNewFolderItem } from '@entities/rbms/folder/folder.schema'

const readError = (input: { name: string; description: string }) => folderMetaFormSchema.safeParse(input).error?.issues[0]?.message ?? null

test('이름과 설명은 다듬은 뒤에 검사한다', () => {
    expect(folderMetaFormSchema.parse({ name: '  앞뒤 공백  ', description: ' 설명 ' })).toEqual({ name: '앞뒤 공백', description: '설명' })
    expect(folderMetaFormSchema.parse({ name: '\u{1112}\u{1161}', description: '' }).name).toBe('하')
    expect(readError({ name: 'a'.repeat(FOLDER_LIMIT.NAME_MAX), description: '' })).toBeNull()
})

test.each([
    ['   ', '', 'nameRequired'],
    ['a'.repeat(FOLDER_LIMIT.NAME_MAX + 1), '', 'nameTooLong'],
    ['줄\n바꿈', '', 'controlCharacter'],
    ['설명 초과', 'b'.repeat(FOLDER_LIMIT.DESCRIPTION_MAX + 1), 'descriptionTooLong'],
])('이름 %p 의 오류는 문구의 이름으로 온다', (name, description, expected) => {
    expect(readError({ name, description })).toBe(expected)
})

test('메모는 100자까지다', () => {
    expect(folderNoteFormSchema.safeParse('a'.repeat(FOLDER_LIMIT.NOTE_MAX)).success).toBe(true)
    expect(folderNoteFormSchema.safeParse('a'.repeat(FOLDER_LIMIT.NOTE_MAX + 1)).error?.issues[0]?.message).toBe('noteTooLong')
})

test('새 곡은 틀린 sha256 을 빼고 긴 제목을 글자 단위로 자른다', () => {
    const item = toNewFolderItem({ md5: 'a'.repeat(32), sha256: 'not-a-hash', title: '😀'.repeat(500) })

    expect(item).not.toHaveProperty('sha256')
    expect([...(item.title ?? '')]).toHaveLength(FOLDER_LIMIT.TEXT_COPY_MAX)
    expect([item.artist, item.note]).toEqual(['', ''])
})

test('폴더의 id 는 서버가 만든 모양만 받는다', () => {
    expect(isFolderId('uf_623ec6e8ddc745d58514a68517281c')).toBe(true)
    expect(['uf_XYZ', '../a', ''].some(isFolderId)).toBe(false)
})
