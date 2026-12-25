import { describe, expect, test } from 'bun:test'
import { render } from '@testing-library/react'
import { PageTransition } from '@shared/trip/ui/page-transition'

describe('PageTransition', () => {
    test('인쇄 규칙이 고르는 속성을 화면을 감싼 요소에 남긴다', () => {
        const { container, getByRole } = render(
            <PageTransition>
                <main>문서</main>
            </PageTransition>,
        )

        expect(container.querySelector('[data-page-transition="true"]')?.contains(getByRole('main'))).toBe(true)
    })
})
