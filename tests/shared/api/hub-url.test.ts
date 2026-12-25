import { afterEach, describe, expect, test } from 'bun:test'
import { createServerHubUrl, getHubUploadUrl, getHubUrl } from '@shared/api/hub-url'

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
