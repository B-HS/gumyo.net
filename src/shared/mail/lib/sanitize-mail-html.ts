import DOMPurify from 'dompurify'
import { getHubUploadUrl, getHubUrl } from '@shared/api/hub-url'
import { removeDisguisingCharacters } from '@shared/mail/lib/disguising-characters'

type SanitizeMailHtmlOptions = {
    isReplyQuote?: boolean
}

export const MAIL_LINK_SELECTOR = 'a, area, math [href]'

const FORBIDDEN_TAGS = ['script', 'iframe', 'object', 'embed', 'form', 'base', 'meta', 'link']

const FORBIDDEN_ATTRIBUTES = ['srcdoc', 'action', 'formaction']

const RELATIVE_URL_BASE = 'https://relative.invalid'

export const UNOPENABLE_LINK_URL = `${RELATIVE_URL_BASE}/`

const STYLE_COMMENT_DELIMITER_PATTERN = /(<style\b[^<>]*>)\s*<!--|-->\s*(<\/style\s*>)/gi

const NO_BREAK_SPACE = '\xa0'

const RESOURCE_URL_ATTRIBUTES = ['src', 'poster', 'background', 'href', 'xlink:href']

const LOCAL_REFERENCE_PATTERN = /^\s*(?:#|$)/
const DATA_URL_PATTERN = /\bdata:\S*/gi
const SRCSET_DESCRIPTOR_PATTERN = /^[\d.]*[wxh]?$/i

const CSS_NEWLINE_PATTERN = /\r\n?|\f/g
const CSS_ESCAPE_PATTERN = /\\(?:([\da-f]{1,6})\s?|([\s\S]))/gi
const CSS_QUOTE_PATTERN = /^["']|["']$/g
const CSS_COMMENT_SOURCE = String.raw`/\*[\s\S]*?(?:\*/|$)`
const CSS_STRING_SOURCE = String.raw`"(?:\\[\s\S]|[^"\\\n])*"?|'(?:\\[\s\S]|[^'\\\n])*'?`
const CSS_URL_FUNCTION_SOURCE = String.raw`(?:u|\\0{0,4}[57]5\s?|\\[u])(?:r|\\0{0,4}[57]2\s?|\\[r])(?:l|\\0{0,4}[46]c\s?|\\[l])\(\s*`
const CSS_TOKEN_PATTERN = new RegExp(
    String.raw`${CSS_COMMENT_SOURCE}|(${CSS_URL_FUNCTION_SOURCE})(?:${CSS_STRING_SOURCE}|(?:\\[\s\S]|[^)\\])*)|${CSS_STRING_SOURCE}|\\[\s\S]`,
    'gi',
)
const BLOCKED_CSS_URL = '"about:invalid"'

const LAST_CODE_POINT = 0x10ffff

const toAbsoluteUrl = (href: string) => {
    if (!URL.canParse(href, RELATIVE_URL_BASE)) return null
    const url = new URL(href, RELATIVE_URL_BASE)
    if (url.origin === RELATIVE_URL_BASE) return null
    const isReadable = removeDisguisingCharacters(href) === href && !href.includes(NO_BREAK_SPACE)
    return URL.canParse(href) && isReadable ? href : url.href
}

const normalizeLinks = (root: Element, isReplyQuote: boolean) => {
    root.querySelectorAll(MAIL_LINK_SELECTOR).forEach((link) => {
        const authoredHref = link.getAttribute('href') ?? link.getAttribute('xlink:href')
        link.removeAttribute('xlink:href')
        if (authoredHref === null) return
        const href = authoredHref.trim()
        const normalizedHref = href.startsWith('#') ? href : toAbsoluteUrl(href)
        if (!normalizedHref && isReplyQuote) {
            link.removeAttribute('href')
            return
        }
        link.setAttribute('href', normalizedHref ?? UNOPENABLE_LINK_URL)
    })
}

const readHostname = (url: string, base?: string) => (URL.canParse(url, base) ? new URL(url, base).hostname : '')

const decodeCssEscapes = (text: string) =>
    text.replace(CSS_ESCAPE_PATTERN, (_, hex: string | undefined, character: string | undefined) => {
        if (hex) return String.fromCodePoint(Math.min(Number.parseInt(hex, 16), LAST_CODE_POINT))
        return character === '\n' ? '' : (character ?? '')
    })

const removeAppResources = (root: Element) => {
    const appHostnames = [readHostname(getHubUrl()), readHostname(getHubUploadUrl()), window.location.hostname].filter(Boolean)
    const isAppUrl = (url: string, base = document.baseURI) => !LOCAL_REFERENCE_PATTERN.test(url) && appHostnames.includes(readHostname(url, base))
    const isAppSrcset = (srcset: string) =>
        srcset
            .replace(DATA_URL_PATTERN, '')
            .split(/[\s,]+/)
            .some((part) => !SRCSET_DESCRIPTOR_PATTERN.test(part) && isAppUrl(part))
    const removeAppCssUrls = (css: string) =>
        css.replace(CSS_NEWLINE_PATTERN, '\n').replace(CSS_TOKEN_PATTERN, (token: string, urlFunction: string | undefined) => {
            if (token.startsWith('/*')) return token
            const address = decodeCssEscapes(token.slice(urlFunction?.length ?? 0).replace(CSS_QUOTE_PATTERN, ''))
            if (!isAppUrl(address, urlFunction ? undefined : RELATIVE_URL_BASE)) return token
            return `${urlFunction ?? ''}${BLOCKED_CSS_URL}`
        })

    for (const element of root.querySelectorAll('*')) {
        const urlAttributes = element.matches(MAIL_LINK_SELECTOR) ? [] : RESOURCE_URL_ATTRIBUTES
        for (const { name, value } of [...element.attributes]) {
            if (name === 'srcset' ? isAppSrcset(value) : urlAttributes.includes(name) && isAppUrl(value)) {
                element.removeAttribute(name)
                continue
            }
            if (!value.includes('(')) continue
            const css = removeAppCssUrls(value)
            if (css !== value) element.setAttribute(name, css)
        }
    }
    root.querySelectorAll('style').forEach((style) => {
        const css = removeAppCssUrls(style.textContent)
        if (css !== style.textContent) style.textContent = css
    })
}

export const sanitizeMailHtml = (html: string, { isReplyQuote = false }: SanitizeMailHtmlOptions = {}) => {
    const source = isReplyQuote ? html.replace(STYLE_COMMENT_DELIMITER_PATTERN, '$1$2') : html
    const body = DOMPurify.sanitize(source, {
        FORBID_TAGS: FORBIDDEN_TAGS,
        FORBID_ATTR: FORBIDDEN_ATTRIBUTES,
        ADD_ATTR: ['target'],
        FORCE_BODY: isReplyQuote,
        RETURN_DOM: true,
    })
    normalizeLinks(body, isReplyQuote)
    removeAppResources(body)
    return body.innerHTML
}
