import { describe, it, expect } from 'bun:test'
import { buildSignatureHtml } from '@widgets/mail/compose-form/signature'

describe('buildSignatureHtml', () => {
    it('returns an empty string for empty or whitespace-only signatures', () => {
        expect(buildSignatureHtml('')).toBe('')
        expect(buildSignatureHtml('   \n  ')).toBe('')
        expect(buildSignatureHtml(null)).toBe('')
        expect(buildSignatureHtml(undefined)).toBe('')
    })

    it('builds a delimiter block with two blank lines and the -- separator', () => {
        const html = buildSignatureHtml('Alice')
        expect(html).toBe('<p><br></p><p><br></p><p>-- <br>Alice</p>')
    })

    it('preserves line breaks as <br>', () => {
        const html = buildSignatureHtml('Alice\nAcme Inc.')
        expect(html).toContain('Alice<br>Acme Inc.')
    })

    it('HTML-escapes the plain-text signature', () => {
        const html = buildSignatureHtml('<b>A</b> & "Co" \'x\'')
        expect(html).toContain('&lt;b&gt;A&lt;/b&gt; &amp; &quot;Co&quot; &#39;x&#39;')
        expect(html).not.toContain('<b>')
    })
})
