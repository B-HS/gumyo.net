import { beforeEach, expect, test } from 'bun:test'
import { renderHook } from '@testing-library/react'
import { usePrintDocumentTitle } from '@shared/rirekisyo/hooks/use-print-document-title'

const SITE_TITLE = '履歴書ジェネレーター'

beforeEach(() => {
    document.title = SITE_TITLE
})

test.each([
    ['resume', '見本　花子', 'RESUME_見本花子'],
    ['cv', '見本 花子', 'CV_見本花子'],
    ['resume', ' ', 'RESUME'],
    ['cv', '', 'CV'],
] as const)('%s 문서의 이름 "%s" 은 %s 가 된다', (type, name, title) => {
    const { unmount } = renderHook(() => usePrintDocumentTitle({ type, data: { name } }))
    expect(document.title).toBe(title)

    unmount()
    expect(document.title).toBe(SITE_TITLE)
})

test('문서를 읽기 전에는 제목을 바꾸지 않는다', () => {
    renderHook(() => usePrintDocumentTitle(undefined))
    expect(document.title).toBe(SITE_TITLE)
})

test('다음 화면이 정한 제목은 되돌리지 않는다', () => {
    const { unmount } = renderHook(() => usePrintDocumentTitle({ type: 'cv', data: { name: '' } }))
    document.title = '다음 화면'

    unmount()
    expect(document.title).toBe('다음 화면')
})
