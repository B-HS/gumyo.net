import { expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { PageScrollTools } from '@shared/ui/page-scroll-tools'

const LABEL = '맨 위로 이동'

const getGoToTop = () => screen.queryByRole('button', { name: LABEL, hidden: true })

test('맨 위로 버튼은 받은 이름을 쓰고 끌 수 있다', () => {
    const { rerender } = render(<PageScrollTools goToTopLabel={LABEL} />)
    expect(getGoToTop()).not.toBeNull()

    rerender(<PageScrollTools goToTopLabel={LABEL} hasGoToTop={false} />)
    expect(getGoToTop()).toBeNull()
})
