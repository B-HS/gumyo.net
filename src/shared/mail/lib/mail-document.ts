const BODY_THEME_PROPERTIES = [
    'color-scheme',
    '--sp-background',
    '--sp-foreground',
    '--sp-muted',
    '--sp-muted-foreground',
    '--sp-border',
    '--sp-ring',
    '--sp-font-sans',
    '--sp-radius-control',
    '--sp-weight-semibold',
]

const QUOTE_TOGGLE_ATTRIBUTE = 'data-quote-toggle'

const QUOTE_TOGGLE_STYLE =
    'display:inline-block;cursor:pointer;background:var(--sp-muted);border:1px solid var(--sp-border);border-radius:var(--sp-radius-control);padding:0 8px;margin:6px 0;color:var(--sp-muted-foreground);font-weight:var(--sp-weight-semibold);line-height:18px;user-select:none;'

const SURFACE_ATTRIBUTE = 'data-mail-surface'

export const CID_SOURCE_ATTRIBUTE = 'data-cid-src'

const OPAQUE_ALPHA_MIN = 0.5

const LIGHT_SURFACE_LUMINANCE_MIN = 0.179

export const readBodyThemeRule = () => {
    const rootStyle = getComputedStyle(document.documentElement)
    const readProperty = (property: string) => rootStyle.getPropertyValue(property).trim()
    const declarations = BODY_THEME_PROPERTIES.map((property) => `${property}: ${readProperty(property)};`)
    const [inkOnLight, inkOnDark] =
        readProperty('color-scheme') === 'dark' ? ['--sp-background', '--sp-foreground'] : ['--sp-foreground', '--sp-background']
    return `:root { ${declarations.join(' ')} --mail-ink-on-light: var(${inkOnLight}); --mail-ink-on-dark: var(${inkOnDark}); }`
}

const buildDocument = (cleanHtml: string, contentSecurityPolicy: string) => `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">${contentSecurityPolicy && `<meta http-equiv="Content-Security-Policy" content="${contentSecurityPolicy}">`}
<style>
  html, body { margin: 0; padding: 0; overflow: hidden; }
  html { -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale; }
  body { font-family: var(--sp-font-sans); font-size: 14px; line-height: 1.6; color: var(--sp-foreground); background: transparent; word-break: keep-all; overflow-wrap: break-word; }
  img { max-width: 100%; height: auto; }
  a { color: inherit; text-decoration: underline; text-underline-offset: 4px; cursor: pointer; }
  pre { white-space: pre-wrap; }
  [${SURFACE_ATTRIBUTE}='light'] { color: var(--mail-ink-on-light); }
  [${SURFACE_ATTRIBUTE}='dark'] { color: var(--mail-ink-on-dark); }
  [${QUOTE_TOGGLE_ATTRIBUTE}]:focus-visible { outline: 1px solid var(--sp-ring); outline-offset: -1px; }
</style>
</head>
<body>${cleanHtml}</body>
</html>`

const deferCidImages = (html: string) => {
    const template = document.createElement('template')
    template.innerHTML = html
    template.content.querySelectorAll('img').forEach((img) => {
        const src = img.getAttribute('src')
        if (!src?.trim().toLowerCase().startsWith('cid:')) return
        img.setAttribute(CID_SOURCE_ATTRIBUTE, src)
        img.removeAttribute('src')
    })
    return template.innerHTML
}

const toLinearChannel = (channel: number) => {
    const value = channel / 255
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
}

const readSurfaceTone = (color: string) => {
    const channels = color
        .match(/^rgba?\(([^)]+)\)$/)?.[1]
        .split(/[\s,/]+/)
        .filter(Boolean)
        .map(Number)
    if (!channels || channels.length < 3 || channels.some(Number.isNaN)) return null
    const [red, green, blue, alpha = 1] = channels
    if (alpha < OPAQUE_ALPHA_MIN) return null
    const luminance = 0.2126 * toLinearChannel(red) + 0.7152 * toLinearChannel(green) + 0.0722 * toLinearChannel(blue)
    return luminance > LIGHT_SURFACE_LUMINANCE_MIN ? 'light' : 'dark'
}

const markAuthoredSurfaces = (doc: Document) => {
    const view = doc.defaultView
    if (!view || !doc.body) return
    const defaultColor = view.getComputedStyle(doc.body).color
    const elements = [...doc.body.querySelectorAll<HTMLElement>('*')]
    const tones = elements.map((element) => {
        const style = view.getComputedStyle(element)
        return style.color === defaultColor ? readSurfaceTone(style.backgroundColor) : null
    })
    elements.forEach((element, index) => {
        const tone = tones[index]
        if (tone) element.setAttribute(SURFACE_ATTRIBUTE, tone)
    })
}

const findQuotedSection = (doc: Document): HTMLElement | null => {
    const selectors = ['.gmail_quote', 'blockquote[type="cite"]', '.moz-cite-prefix', '#divRplyFwdMsg', '#appendonsend', 'blockquote']
    for (const selector of selectors) {
        const el = doc.querySelector<HTMLElement>(selector)
        if (el) return el
    }
    return null
}

const foldQuotedSection = (doc: Document, label: string) => {
    const quote = findQuotedSection(doc)
    if (!quote?.parentNode) return null
    const button = doc.createElement('div')
    const setOpen = (isOpen: boolean) => {
        quote.style.display = isOpen ? '' : 'none'
        button.setAttribute('aria-expanded', String(isOpen))
    }
    button.textContent = '···'
    button.setAttribute(QUOTE_TOGGLE_ATTRIBUTE, '')
    button.setAttribute('role', 'button')
    button.setAttribute('tabindex', '0')
    button.setAttribute('aria-label', label)
    button.style.cssText = QUOTE_TOGGLE_STYLE
    setOpen(false)
    quote.parentNode.insertBefore(button, quote)
    return { button, setOpen, isOpen: () => quote.style.display !== 'none' }
}

export const writeMailDocument = (doc: Document, cleanHtml: string, contentSecurityPolicy = '') => {
    doc.open()
    doc.write(buildDocument(deferCidImages(cleanHtml), contentSecurityPolicy))
    doc.close()
    doc.head.querySelector('meta[http-equiv]')?.remove()
}

export const prepareMailDocument = (doc: Document, quoteToggleLabel: string) => {
    const themeStyle = doc.createElement('style')
    const applyTheme = () => {
        themeStyle.textContent = readBodyThemeRule()
    }
    applyTheme()
    doc.head.append(themeStyle)
    markAuthoredSurfaces(doc)
    return { applyTheme, quoteToggle: foldQuotedSection(doc, quoteToggleLabel) }
}
