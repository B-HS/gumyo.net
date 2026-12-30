import { describe, expect, spyOn, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { type FC, useState } from 'react'
import type { ImageFormat } from '@entities/badge/badge-image/badge-image-path'
import type { Badge } from '@entities/badge/badge-set/badge.schema'
import { createBadgeWithId } from '@entities/badge/badge-set/badge-set'
import { buildBadgeOutput, type OutputFormat } from '@entities/badge/badge-set/build-badge-output'
import { setUpFakeToast } from '@tests/support/fake-toast'

const { showSuccess, showError } = setUpFakeToast()
const { BadgeOutput } = await import('@features/badge/badge-output/badge-output')

const BADGE = createBadgeWithId('one', 'ts', 250)
const writeText = spyOn(navigator.clipboard, 'writeText')

const Harness: FC<{ badges: readonly Badge[] }> = ({ badges }) => {
    const [outputFormat, setOutputFormat] = useState<OutputFormat>('markdown')
    const [imageFormat, setImageFormat] = useState<ImageFormat>('svg')

    return (
        <BadgeOutput
            badges={badges}
            outputFormat={outputFormat}
            imageFormat={imageFormat}
            onOutputFormatChange={setOutputFormat}
            onImageFormatChange={setImageFormat}
        />
    )
}

const selectImageFormat = (value: ImageFormat) => fireEvent.change(screen.getByRole('combobox', { name: 'Image format' }), { target: { value } })
const selectTab = (name: string) => fireEvent.mouseDown(screen.getByRole('tab', { name }), { button: 0 })
const pressCopy = () => act(async () => fireEvent.click(screen.getByRole('button', { name: 'Copy' })))

describe('BadgeOutput', () => {
    test('탭과 그림 형식에 맞는 글자를 보이고 보이는 그대로 복사한다', async () => {
        writeText.mockResolvedValueOnce(undefined)
        render(<Harness badges={[BADGE]} />)
        expect(screen.getByRole('tabpanel', { name: 'Markdown' }).textContent).toBe(
            buildBadgeOutput([BADGE], { outputFormat: 'markdown', imageFormat: 'svg' }),
        )

        selectTab('HTML')
        selectImageFormat('png-2')
        const html = buildBadgeOutput([BADGE], { outputFormat: 'html', imageFormat: 'png-2' })
        const panel = screen.getByRole('tabpanel', { name: 'HTML' })
        expect(panel.textContent).toBe(html)
        expect(panel.querySelector<HTMLElement>('[data-slot=scroll-frame-viewport]')?.tabIndex).toBe(0)

        await pressCopy()
        expect(writeText).toHaveBeenLastCalledWith(html)
        expect(showSuccess).toHaveBeenCalledWith('Copied as HTML')
    })

    test('복사하지 못하면 오류를 알린다', async () => {
        writeText.mockRejectedValueOnce(new Error('denied'))
        render(<Harness badges={[BADGE]} />)

        await pressCopy()
        expect(showError).toHaveBeenCalledWith('Could not copy the badges')
        expect(showSuccess).not.toHaveBeenCalled()
    })

    test('묶음이 비면 복사를 막는다', () => {
        render(<Harness badges={[]} />)

        expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Copy' }).disabled).toBe(true)
    })

    test('너무 큰 배지의 안내는 그려지지 않는 배율에서만 보인다', () => {
        render(<Harness badges={[{ ...BADGE, width: 1000, height: 500 }]} />)
        const status = screen.getByRole('status')
        expect(status.childElementCount).toBe(0)

        selectImageFormat('png-3')
        expect(status.textContent).toContain('too large for PNG 3x')

        selectImageFormat('png-2')
        expect(status.childElementCount).toBe(0)
    })

    test('점선과 원뿔의 안내는 저마다 맞는 형식에서만 보인다', () => {
        render(<Harness badges={[{ ...BADGE, tailwind: 'border border-dashed bg-conic' }]} />)
        const status = screen.getByRole('status')
        expect(status.textContent).toStartWith('Conic gradients')

        selectImageFormat('png-1')
        expect(status.childElementCount).toBe(0)

        selectImageFormat('png-3')
        expect(status.textContent).toStartWith('Thin dashed borders')
    })
})
