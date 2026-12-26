import { expect, test } from 'bun:test'

const NGINX_CONFIG = 'deploy/nginx/hub-api.example.conf'
const PUBLIC_API_REDIRECT = /location ~ (\S+) \{\s*return 308/

const readPattern = async () => new RegExp(PUBLIC_API_REDIRECT.exec(await Bun.file(NGINX_CONFIG).text())?.[1] ?? '(?!)')

test.each([
    ['/api/v1/trips/', '/api/v1/trips'],
    ['/api/v1/trips/a1-b2//', '/api/v1/trips/a1-b2'],
    ['/api/v1/openapi.json/', '/api/v1/openapi.json'],
])('trip 의 공개 API 는 %s 를 끝의 / 를 뗀 주소로 보낸다', async (path, target) => {
    expect((await readPattern()).exec(path)?.[1]).toBe(target)
})

test.each(['/api/v1/openapi.json', '/api/v1/trips', '/api/v1/', '/api/v1/trips\n/', '/api/v1/a\nb/', '/api/trips/'])(
    '%j 는 옮기지 않는다',
    async (path) => {
        expect((await readPattern()).test(path)).toBe(false)
    },
)
