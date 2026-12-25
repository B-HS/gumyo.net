import { afterAll, beforeAll } from 'bun:test'

const TEXT_BOX = { x: 0, y: 0, width: 100, height: 16 }

const { happyDOM } = globalThis as typeof globalThis & { happyDOM: { settings: { enableIframePageLoading: boolean } } }

const sharedRange = Object.getPrototypeOf(Range.prototype)
const sharedDocument = Object.getPrototypeOf(HTMLDocument.prototype)

export const installMailFrameLayout = () => {
    const originalGetClientRects = sharedRange.getClientRects

    beforeAll(() => {
        happyDOM.settings.enableIframePageLoading = true
        sharedRange.getClientRects = () => [DOMRect.fromRect(TEXT_BOX)]
        sharedDocument.getAnimations = () => []
    })

    afterAll(() => {
        happyDOM.settings.enableIframePageLoading = false
        sharedRange.getClientRects = originalGetClientRects
        delete sharedDocument.getAnimations
    })
}
