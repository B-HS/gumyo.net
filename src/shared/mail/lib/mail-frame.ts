import { fitIframeToContent } from '@shared/mail/lib/fit-iframe-to-content'
import { prepareMailDocument, readBodyThemeRule, writeMailDocument } from '@shared/mail/lib/mail-document'
import { flattenRuleColumns, measureStyleCost } from '@shared/mail/lib/style-cost'

type MailFrameOptions = {
    quoteToggleLabel: string
    isQuoteOpen: boolean
}

const MAIL_WIDTH_SOURCE_SELECTOR = '[data-mail-pane], [data-mail-body]'

const FRAME_CONTENT_SECURITY_POLICY = "default-src 'none'; style-src 'unsafe-inline'; img-src data:"

const IMAGE_PLACEHOLDER_RULE = `:where(img:not([width][height], [src^='data:' i])) { content: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='360' height='120'/%3E"); }`

const SETTLED_ANIMATION_TIME_MS = 5_000

const LAYOUT_PASS_COUNT = 2

const STYLE_COST_LIMIT = 50_000_000

const readMailBodyWidth = () => {
    const source = [...document.querySelectorAll(MAIL_WIDTH_SOURCE_SELECTOR)].filter((element) => element.clientWidth > 0).at(-1)
    if (!source) return window.innerWidth
    const { paddingLeft, paddingRight } = getComputedStyle(source)
    return source.clientWidth - Number.parseFloat(paddingLeft) - Number.parseFloat(paddingRight)
}

export const readMailFrameKey = () => `${readMailBodyWidth()} ${readBodyThemeRule()}`

const settleAnimations = (doc: Document) => {
    for (const animation of doc.getAnimations()) {
        if (animation.timeline === doc.timeline && animation.playState !== 'paused') animation.currentTime = SETTLED_ANIMATION_TIME_MS
    }
}

export const readMailFrame = (
    cleanHtml: string,
    { quoteToggleLabel, isQuoteOpen }: MailFrameOptions,
    read: (view: Window, quoteToggle: Element | undefined) => string,
) => {
    if (measureStyleCost(cleanHtml) > STYLE_COST_LIMIT) return ''

    const container = document.createElement('div')
    container.style.cssText = `position:fixed;visibility:hidden;width:${readMailBodyWidth()}px`
    const frame = document.createElement('iframe')
    frame.setAttribute('sandbox', 'allow-same-origin')
    frame.setAttribute('scrolling', 'no')
    frame.className = 'w-full border-0'
    container.append(frame)
    document.body.append(container)

    try {
        const view = frame.contentWindow
        if (!view) return ''
        const doc = view.document
        writeMailDocument(doc, cleanHtml, FRAME_CONTENT_SECURITY_POLICY)
        flattenRuleColumns(doc.styleSheets)
        doc.styleSheets[0]?.insertRule(IMAGE_PLACEHOLDER_RULE)
        const { quoteToggle } = prepareMailDocument(doc, quoteToggleLabel)
        quoteToggle?.setOpen(isQuoteOpen)
        for (let pass = 0; pass < LAYOUT_PASS_COUNT; pass += 1) {
            settleAnimations(doc)
            fitIframeToContent(frame)
        }
        settleAnimations(doc)
        return read(view, quoteToggle?.button)
    } finally {
        container.remove()
    }
}
