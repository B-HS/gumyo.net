import { expect, test } from 'bun:test'
import { joinCommentFiles, splitCommentFiles } from '@entities/memo/comment/comment-files'

const FILES = [
    { id: 'f1', name: '영수증 [12월].pdf' },
    { id: 'f2', name: '빵.png' },
]

test('댓글의 글 뒤에 첨부를 링크로 붙이고 그대로 되읽는다', () => {
    const text = joinCommentFiles('[@김서연](/app/u/u1) 이것 보세요\n\n두 장이에요', FILES)
    expect(text).toEndWith('\n\n[영수증 \\[12월\\].pdf](/app/f/f1)\n[빵.png](/app/f/f2)')
    expect(splitCommentFiles(text)).toEqual({ text: '[@김서연](/app/u/u1) 이것 보세요\n\n두 장이에요', files: FILES })
})

test('글이나 첨부만 있어도 되고, 첨부가 없으면 글을 바꾸지 않는다', () => {
    expect(splitCommentFiles(joinCommentFiles('', FILES))).toEqual({ text: '', files: FILES })
    expect(joinCommentFiles('글', [])).toBe('글')
    expect(splitCommentFiles(' 글\n\n\n\n끝 ')).toEqual({ text: ' 글\n\n\n\n끝 ', files: [] })
    expect(splitCommentFiles('![그림](/app/f/a) 앞의 그림').files).toEqual([{ id: 'a', name: '그림' }])
})
