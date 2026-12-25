import { afterEach, describe, expect, test } from 'bun:test'
import { createHubUrl, createServerHubUrl, getHubUploadUrl, getHubUrl } from '@shared/api/hub-url'

const NAMES = ['HUB_API_URL', 'NEXT_PUBLIC_HUB_API_URL', 'NEXT_PUBLIC_HUB_UPLOAD_URL', 'NODE_ENV']
const ORIGINAL_ENV = NAMES.map((name) => [name, process.env[name]] as const)

afterEach(() => {
    ORIGINAL_ENV.forEach(([name, value]) => {
        if (value === undefined) delete process.env[name]
        else process.env[name] = value
    })
})

describe('hub 주소', () => {
    test('개발에서는 값이 없으면 로컬 hub 를 쓴다', () => {
        expect(getHubUrl()).toBe('http://localhost:9999')
        expect(getHubUploadUrl()).toBe('http://localhost:9999')
    })

    test('운영에서 값이 없으면 이름을 알리고 멈춘다', () => {
        Object.assign(process.env, { NODE_ENV: 'production' })

        expect(getHubUrl).toThrow('NEXT_PUBLIC_HUB_API_URL')
    })

    test('서버는 서버 전용 주소를 먼저 쓴다', () => {
        Object.assign(process.env, { NEXT_PUBLIC_HUB_API_URL: 'https://public.example.test/' })
        expect(createServerHubUrl('/api/x?a=1')).toBe('https://public.example.test/api/x?a=1')

        Object.assign(process.env, { HUB_API_URL: 'http://private.example.test' })
        expect(createServerHubUrl('/api/x')).toBe('http://private.example.test/api/x')
        expect(getHubUrl()).toBe('https://public.example.test')
    })

    test('업로드 주소가 비어 있으면 hub 주소를 쓴다', () => {
        Object.assign(process.env, { NEXT_PUBLIC_HUB_API_URL: 'https://public.example.test', NEXT_PUBLIC_HUB_UPLOAD_URL: ' ' })
        expect(getHubUploadUrl()).toBe('https://public.example.test')

        Object.assign(process.env, { NEXT_PUBLIC_HUB_UPLOAD_URL: 'https://upload.example.test' })
        expect(getHubUploadUrl()).toBe('https://upload.example.test')
    })
})

describe('쿼리 조립', () => {
    test('빈 문자열과 undefined 는 넣지 않고 0 과 false 는 넣는다', () => {
        expect(createHubUrl('/api/blog/posts', { page: 1, keyword: '', categoryId: undefined, isNotice: false, offset: 0 })).toBe(
            'http://localhost:9999/api/blog/posts?page=1&isNotice=false&offset=0',
        )
    })

    test('남는 조건이 없으면 물음표를 붙이지 않는다', () => {
        expect(createHubUrl('/api/drive/folders', { parentId: undefined })).toBe('http://localhost:9999/api/drive/folders')
        expect(createHubUrl('/api/drive/folders')).toBe('http://localhost:9999/api/drive/folders')
    })

    test('글 목록의 조건이 이전과 같은 쿼리로 나간다', () => {
        const query = { page: 2, limit: 10, view: 'summary', keyword: '한글 & 검색', tagIds: '3,5', tagMatch: 'all', isNotice: 'true' }

        expect(new URL(createHubUrl('/api/blog/posts', query)).search).toBe(
            '?page=2&limit=10&view=summary&keyword=%ED%95%9C%EA%B8%80+%26+%EA%B2%80%EC%83%89&tagIds=3%2C5&tagMatch=all&isNotice=true',
        )
    })

    test('서버와 브라우저는 주소만 다르고 쿼리는 같다', () => {
        Object.assign(process.env, { NEXT_PUBLIC_HUB_API_URL: 'https://public.example.test', HUB_API_URL: 'http://private.example.test/' })

        expect(createHubUrl('/api/x', { a: 1 })).toBe('https://public.example.test/api/x?a=1')
        expect(createServerHubUrl('/api/x', { a: 1 })).toBe('http://private.example.test/api/x?a=1')
    })
})
