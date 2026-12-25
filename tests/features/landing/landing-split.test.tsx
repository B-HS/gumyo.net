import { expect, test } from 'bun:test'
import { render } from '@testing-library/react'
import { LandingSplit } from '@features/landing/landing-split'

test('글 칸과 내용 칸이 둘뿐이고 글이 먼저 읽힌다', () => {
    const { container } = render(
        <LandingSplit
            start={
                <>
                    <p>소개</p>
                    <p>특징</p>
                </>
            }>
            <p>첫 내용</p>
        </LandingSplit>,
    )

    expect([...(container.firstElementChild?.children ?? [])].map((cell) => cell.textContent)).toEqual(['소개특징', '첫 내용'])
})

test('높이를 정하는 클래스는 바깥 틀에 붙는다', () => {
    const { container } = render(
        <LandingSplit start='소개' ratio='wide' className='flex-1'>
            내용
        </LandingSplit>,
    )

    expect(container.querySelector('[data-slot="landing-split"]')?.classList.contains('flex-1')).toBe(true)
})
