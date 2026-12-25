import { describe, it, expect } from 'bun:test'
import { fitIframeToContent } from '@shared/mail/lib/fit-iframe-to-content'

const CONTENT_HEIGHT = 300
const PREVIOUS_IFRAME_HEIGHT = 800
const PARENT_SCROLL_TOP = 500

const createLaidOutIframe = (onLayout: () => void = () => undefined) => {
    const parent = document.createElement('div')
    const iframe = document.createElement('iframe')
    parent.appendChild(iframe)
    const doc = document.implementation.createHTMLDocument('')
    doc.body.innerHTML = '<p>short</p>'
    Object.defineProperty(iframe, 'contentDocument', { configurable: true, get: () => doc })

    const iframeHeight = () => Number.parseFloat(iframe.style.height) || 0
    const defineGetter = (target: object, key: string, get: () => number) => Object.defineProperty(target, key, { configurable: true, get })
    defineGetter(doc.body, 'scrollHeight', () => CONTENT_HEIGHT)
    defineGetter(doc.body, 'offsetHeight', () => CONTENT_HEIGHT)
    defineGetter(doc.documentElement, 'offsetHeight', () => CONTENT_HEIGHT)
    defineGetter(doc.documentElement, 'scrollHeight', () => {
        onLayout()
        return Math.max(CONTENT_HEIGHT, iframeHeight())
    })
    return { parent, iframe }
}

describe('fitIframeToContent', () => {
    it('본문이 이전보다 짧아지면 iframe 높이도 줄인다', () => {
        const { iframe } = createLaidOutIframe()
        iframe.style.height = `${PREVIOUS_IFRAME_HEIGHT}px`

        fitIframeToContent(iframe)

        expect(iframe.style.height).toBe(`${CONTENT_HEIGHT}px`)
    })

    it('동작 줄이기의 전환이 걸려도 바로 잴 수 있게 전환을 끈다', () => {
        const { iframe } = createLaidOutIframe()

        fitIframeToContent(iframe)

        expect(iframe.style.transitionProperty).toBe('none')
    })

    it('측정 중 높이를 0 으로 둘 때 조상 스크롤 위치가 밀려도 되돌린다', () => {
        let parentScrollTop = PARENT_SCROLL_TOP
        const { parent, iframe } = createLaidOutIframe(() => {
            parentScrollTop = 0
        })
        Object.defineProperty(parent, 'scrollTop', {
            configurable: true,
            get: () => parentScrollTop,
            set: (value: number) => (parentScrollTop = value),
        })
        iframe.style.height = `${PREVIOUS_IFRAME_HEIGHT}px`

        fitIframeToContent(iframe)

        expect(parent.scrollTop).toBe(PARENT_SCROLL_TOP)
    })
})
