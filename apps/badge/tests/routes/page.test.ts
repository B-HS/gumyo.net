import { describe, test, expect } from 'bun:test'
import { ICON_OPTIONS } from '@utils/icon-options'
import app from '../../dev-server'

describe('GET /', () => {
    test('returns HTML page', async () => {
        const res = await app.request('/')
        expect(res.status).toBe(200)
        expect(res.headers.get('content-type')).toContain('text/html')
    })

    test('contains Icon Generator title', async () => {
        const res = await app.request('/')
        const html = await res.text()
        expect(html).toContain('<title>Icon Generator</title>')
    })

    test('contains settings form', async () => {
        const res = await app.request('/')
        const html = await res.text()
        expect(html).toContain('id="settings-form"')
        expect(html).toContain('id="width"')
        expect(html).toContain('id="height"')
        expect(html).toContain('id="text"')
    })

    test('contains preview section', async () => {
        const res = await app.request('/')
        const html = await res.text()
        expect(html).toContain('id="preview-image"')
        expect(html).toContain('id="preview-container"')
    })

    test('contains action buttons', async () => {
        const res = await app.request('/')
        const html = await res.text()
        expect(html).toContain('id="download-button"')
        expect(html).toContain('id="copy-button"')
        expect(html).toContain('name="output"')
    })

    test('아이콘을 라디오 버튼으로 고를 수 있다', async () => {
        const res = await app.request('/')
        const html = await res.text()
        expect(html).toContain('role="radiogroup"')
        expect(html).toContain('name="icon" value="next"')
        expect(html).toContain('src="/static/icon/next.svg"')
    })

    test('contains font selection', async () => {
        const res = await app.request('/')
        const html = await res.text()
        expect(html).toContain('id="font"')
        expect(html).toContain('id="googleFont"')
        expect(html).toContain('id="fontWeight"')
    })

    test('contains color picker popover components', async () => {
        const res = await app.request('/')
        const html = await res.text()
        expect(html).toContain('id="color-trigger"')
        expect(html).toContain('id="color-popover"')
        expect(html).toContain('id="backgroundColor-trigger"')
        expect(html).toContain('id="backgroundColor-popover"')
        expect(html).toContain('color-swatch')
    })

    test('contains tailwind and css inputs', async () => {
        const res = await app.request('/')
        const html = await res.text()
        expect(html).toContain('id="tailwind"')
        expect(html).toContain('id="css"')
    })

    test('loads client script', async () => {
        const res = await app.request('/')
        const html = await res.text()
        expect(html).toContain('src="/static/client.js"')
    })

    test('loads stylesheet', async () => {
        const res = await app.request('/')
        const html = await res.text()
        expect(html).toContain('href="/static/styles.built.css"')
    })

    test('contains error handling elements', async () => {
        const res = await app.request('/')
        const html = await res.text()
        expect(html).toContain('id="error-container"')
        expect(html).toContain('id="retry-button"')
        expect(html).toContain('id="validationErrors"')
    })

    test('has default preview image URL', async () => {
        const res = await app.request('/')
        const html = await res.text()
        expect(html).toContain('/api/image?width=800')
        expect(html).toContain('text=Badge')
    })
})

describe('GET /static/*', () => {
    test('화면에 그리는 아이콘 파일이 모두 있다', async () => {
        const statuses = await Promise.all(ICON_OPTIONS.map(async ({ value }) => (await app.request(`/static/icon/${value}.svg`)).status))
        expect(statuses.every((status) => status === 200)).toBe(true)
    })

    test('serves client.js', async () => {
        const res = await app.request('/static/client.js')
        expect(res.status).toBe(200)
        expect(res.headers.get('content-type')).toContain('javascript')
    })

    test('serves styles.built.css', async () => {
        const res = await app.request('/static/styles.built.css')
        expect(res.status).toBe(200)
        expect(res.headers.get('content-type')).toContain('css')
    })

    test('returns 404 for non-existent files', async () => {
        const res = await app.request('/static/nonexistent.js')
        expect(res.status).toBe(404)
    })
})
