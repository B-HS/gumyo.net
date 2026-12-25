import { expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { PhotoDropzone } from '@features/scan-cropper/photo-dropzone/photo-dropzone'
import { ScanCropperProviders } from '@shared/scan-cropper/providers/scan-cropper-providers.client'

const renderDropzone = (props: Partial<ComponentProps<typeof PhotoDropzone>> = {}) => {
    const onPick = mock()
    const { container } = render(
        <ScanCropperProviders theme={null} initialLocale='ko'>
            <PhotoDropzone isLoading={false} isDragging={false} onPick={onPick} {...props} />
        </ScanCropperProviders>,
    )
    return { onPick, container }
}

test('버튼으로 고르고 형식과 용량 안내가 버튼의 설명이 된다', () => {
    const { onPick } = renderDropzone()
    const button = screen.getByRole('button', { name: '사진 선택' })
    fireEvent.click(button)

    expect(onPick).toHaveBeenCalledTimes(1)
    expect(document.getElementById(button.getAttribute('aria-describedby') ?? '')?.textContent).toMatch(/JPG.*최대 40MB/)
})

test('불러오는 동안 준비 문구를 보이고 버튼을 막는다', () => {
    const { onPick, container } = renderDropzone({ isLoading: true })
    fireEvent.click(screen.getByRole('button', { name: /사진 선택/ }))

    expect(screen.getByText('사진을 준비하는 중입니다')).toBeDefined()
    expect(container.querySelector('[data-slot="photo-dropzone"]')?.getAttribute('aria-busy')).toBe('true')
    expect(onPick).not.toHaveBeenCalled()
})

test('끄는 동안에만 덮개가 보인다', () => {
    expect(renderDropzone().container.querySelector('[data-slot="file-drop-overlay"]')).toBeNull()
    expect(renderDropzone({ isDragging: true }).container.querySelector('[data-slot="file-drop-overlay"]')).not.toBeNull()
})
