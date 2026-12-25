import { expect, test } from 'bun:test'
import { render } from '@testing-library/react'

const TEXT = '공통 준비 파일'

test('화면을 그릴 수 있다', () => {
    expect(render(<p>{TEXT}</p>).getByText(TEXT).tagName).toBe('P')
})

test('앞 시험의 화면이 남지 않는다', () => {
    expect(document.body.childElementCount).toBe(0)
})

test('server-only 를 가져올 수 있다', async () => {
    expect(await import('server-only')).toBeDefined()
})
