import { describe, expect, test } from 'bun:test'
import { render } from '@testing-library/react'
import { JsonLdScript } from '@shared/ui/json-ld-script'

const HEADLINE = '</script><b>&'

describe('JsonLdScript', () => {
    test('사용자가 쓴 글이 태그를 닫지 못하고 읽으면 원래 글과 같다', () => {
        const { container } = render(<JsonLdScript graph={[{ '@type': 'Article', 'headline': HEADLINE, 'image': undefined }]} />)
        const script = container.querySelector('script[type="application/ld+json"]')
        const text = script?.textContent ?? ''

        expect(text).not.toMatch(/[<>&]/)
        expect(JSON.parse(text)).toEqual({ '@context': 'https://schema.org', '@graph': [{ '@type': 'Article', 'headline': HEADLINE }] })
    })
})
