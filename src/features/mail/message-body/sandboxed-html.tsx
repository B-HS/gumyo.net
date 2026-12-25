'use client'

import { useTranslations } from 'next-intl'
import { useEffect, useRef, useState } from 'react'
import type { FC } from 'react'
import type { fetchMailboxAttachment } from '@entities/mailbox/mailbox-attachment.api'
import type { MailboxAttachment } from '@entities/mailbox/mailbox.schema'
import { loadInlineImages } from '@features/mail/message-body/load-inline-images'
import { fitIframeToContent } from '@shared/mail/lib/fit-iframe-to-content'
import { prepareMailDocument, writeMailDocument } from '@shared/mail/lib/mail-document'
import { MAIL_LINK_SELECTOR, sanitizeMailHtml, UNOPENABLE_LINK_URL } from '@shared/mail/lib/sanitize-mail-html'
import { ExternalLinkDialog } from '@shared/mail/ui/external-link-dialog'

type SandboxedHtmlProps = {
    html: string
    attachments: MailboxAttachment[]
    messageId: number
    fetchAttachment: typeof fetchMailboxAttachment
}

const THEME_ATTRIBUTES = ['class', 'data-theme', 'data-palette', 'data-radius']
const QUOTE_TOGGLE_KEYS = ['Enter', ' ']
const SECONDARY_MOUSE_BUTTON = 2
const LATE_LAYOUT_DELAY_MS = 200

const isElement = (target: EventTarget | null): target is Element => target !== null && 'closest' in target

/** Shows the HTML of a message in a frame without scripts. A link opens only after the visitor confirms its address. */
export const SandboxedHtml: FC<SandboxedHtmlProps> = ({ html, attachments, messageId, fetchAttachment }) => {
    const iframeRef = useRef<HTMLIFrameElement>(null)
    const [pendingUrl, setPendingUrl] = useState<string | null>(null)
    const t = useTranslations('mail')
    const quoteToggleLabel = t('quoteToggle')

    useEffect(() => {
        const iframe = iframeRef.current
        const doc = iframe?.contentDocument
        if (!iframe || !doc) return

        writeMailDocument(doc, sanitizeMailHtml(html))
        const { applyTheme, quoteToggle } = prepareMailDocument(doc, quoteToggleLabel)
        const themeObserver = new MutationObserver(applyTheme)
        themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: THEME_ATTRIBUTES })

        const resize = () => fitIframeToContent(iframe)

        const handleLinkClick = (event: MouseEvent) => {
            const href = isElement(event.target) && event.target.closest(MAIL_LINK_SELECTOR)?.getAttribute('href')
            if (!href || event.button === SECONDARY_MOUSE_BUTTON) return
            const isFragment = href.startsWith('#')
            if (isFragment && event.type === 'click') return
            event.preventDefault()
            event.stopPropagation()
            if (!isFragment && href !== UNOPENABLE_LINK_URL) setPendingUrl(href)
        }
        doc.addEventListener('click', handleLinkClick)
        doc.addEventListener('auxclick', handleLinkClick)

        const handleToggleQuote = () => {
            quoteToggle?.setOpen(!quoteToggle.isOpen())
            resize()
        }
        const handleToggleQuoteKeyDown = (event: KeyboardEvent) => {
            if (!QUOTE_TOGGLE_KEYS.includes(event.key)) return
            event.preventDefault()
            handleToggleQuote()
        }
        quoteToggle?.button.addEventListener('click', handleToggleQuote)
        quoteToggle?.button.addEventListener('keydown', handleToggleQuoteKeyDown)

        doc.querySelectorAll('img').forEach((img) => {
            if (img.complete) return
            img.addEventListener('load', resize)
            img.addEventListener('error', resize)
        })
        const releaseInlineImages = loadInlineImages(doc, { messageId, attachments, fetchAttachment, onImageLoad: resize })

        const resizeObserver = new ResizeObserver(resize)
        resizeObserver.observe(doc.body)
        resize()
        const frameRequest = requestAnimationFrame(resize)
        const timer = setTimeout(resize, LATE_LAYOUT_DELAY_MS)

        return () => {
            doc.removeEventListener('click', handleLinkClick)
            doc.removeEventListener('auxclick', handleLinkClick)
            quoteToggle?.button.removeEventListener('click', handleToggleQuote)
            quoteToggle?.button.removeEventListener('keydown', handleToggleQuoteKeyDown)
            releaseInlineImages()
            resizeObserver.disconnect()
            themeObserver.disconnect()
            cancelAnimationFrame(frameRequest)
            clearTimeout(timer)
        }
    }, [html, attachments, messageId, fetchAttachment, quoteToggleLabel])

    return (
        <>
            <iframe ref={iframeRef} sandbox='allow-same-origin' className='w-full overflow-hidden border-0' scrolling='no' title={t('body')} />
            <ExternalLinkDialog url={pendingUrl} onClose={() => setPendingUrl(null)} />
        </>
    )
}
