import { textToHtml } from '@shared/mail/lib/email-html'

export const buildSignatureHtml = (signature: string | null | undefined) => {
    if (!signature?.trim()) return ''
    return `<p><br></p><p><br></p><p>-- <br>${textToHtml(signature)}</p>`
}
