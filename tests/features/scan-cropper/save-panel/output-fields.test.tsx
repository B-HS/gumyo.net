import { expect, mock, test } from 'bun:test'
import { fireEvent, render, screen, within } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { ScanCropperProviders } from '@shared/scan-cropper/providers/scan-cropper-providers.client'
import { OutputFields } from '@features/scan-cropper/save-panel/output-fields'

const SETTINGS = { rotation: 0, flipX: false, flipY: false, customWidth: '', fileName: '' } as const

const renderFields = (props: Partial<ComponentProps<typeof OutputFields>> = {}) => {
    const handleChange = mock()
    render(
        <ScanCropperProviders theme={null} initialLocale='ko'>
            <OutputFields settings={SETTINGS} onChange={handleChange} maxWidth={2480} defaultFileName='sample-scan' format='jpeg' {...props} />
        </ScanCropperProviders>,
    )

    return handleChange
}

test('너비와 파일 이름을 이름으로 찾아 고친다', () => {
    const handleChange = renderFields()
    const width = screen.getByRole('spinbutton', { name: '너비 직접 지정' })
    const fileName = screen.getByRole('textbox', { name: '파일 이름' })

    fireEvent.change(width, { target: { value: '400' } })
    fireEvent.change(fileName, { target: { value: '영수증' } })

    expect(handleChange.mock.calls).toEqual([[{ customWidth: '400' }], [{ fileName: '영수증' }]])
    expect(document.getElementById(width.getAttribute('aria-describedby') ?? '')?.textContent).toBe('최대 2480px')
    expect(fileName.getAttribute('placeholder')).toBe('sample-scan')
    expect(screen.getByText('.jpg').textContent).toBe('.jpg')
})

test('회전은 숫자로 넘기고 고른 각도를 다시 눌러도 풀리지 않는다', () => {
    const handleChange = renderFields()
    const rotation = within(screen.getByRole('radiogroup', { name: '회전' }))

    fireEvent.click(rotation.getByRole('radio', { name: '0°' }))
    fireEvent.click(rotation.getByRole('radio', { name: '90°' }))

    expect(handleChange.mock.calls).toEqual([[{ rotation: 90 }]])
})

test('좌우는 세로 축, 상하는 가로 축의 그림을 보이고 따로 켠다', () => {
    const handleChange = renderFields({ settings: { ...SETTINGS, flipY: true } })
    const flip = within(screen.getByRole('group', { name: '반전' }))
    const horizontal = flip.getByRole('button', { name: '좌우' })
    const vertical = flip.getByRole('button', { name: '상하' })

    expect(horizontal.querySelector('.lucide-carets-to-axis-dashed-vertical')).not.toBeNull()
    expect(vertical.querySelector('.lucide-carets-to-axis-dashed-horizontal')).not.toBeNull()

    fireEvent.click(horizontal)
    fireEvent.click(vertical)

    expect(handleChange.mock.calls).toEqual([[{ flipX: true }], [{ flipY: false }]])
})

test('결과가 없으면 모두 막는다', () => {
    renderFields({ maxWidth: null })
    const controls = [
        ...screen.getAllByRole('radio'),
        ...screen.getAllByRole('button').filter((button) => button.hasAttribute('aria-pressed')),
        screen.getByRole('spinbutton'),
        screen.getByRole('textbox'),
    ]

    expect(controls.length).toBe(8)
    expect(controls.every((control) => control.hasAttribute('disabled'))).toBe(true)
})
