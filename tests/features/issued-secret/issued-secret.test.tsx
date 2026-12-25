import { expect, mock, spyOn, test } from 'bun:test'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { IssuedSecret } from '@features/issued-secret/issued-secret'

const SECRET = 'sample_not_a_real_value'
const PROPS = {
    title: '토큰이 생성되었습니다',
    description: '지금 복사하세요. 다시 표시되지 않습니다.',
    secret: SECRET,
    copyLabel: '토큰 복사',
    copyMessages: { success: '토큰을 복사했습니다', error: '토큰을 복사하지 못했습니다' },
    closeLabel: '닫기',
}

const writeText = spyOn(navigator.clipboard, 'writeText')

test('제목이 구역의 이름이고 알리는 글에는 원문이 없다', () => {
    render(<IssuedSecret {...PROPS} onClose={mock()} />)
    const section = screen.getByRole('region', { name: PROPS.title })

    expect(within(section).getByText(SECRET).tagName).toBe('CODE')
    expect(within(section).getByRole('alert').textContent).toBe(PROPS.title + PROPS.description)
})

test.each([
    { result: '성공', copy: () => writeText.mockResolvedValueOnce(undefined) },
    { result: '실패', copy: () => writeText.mockRejectedValueOnce(new Error('denied')) },
])('복사에 $result 해도 원문이 남고 닫기를 눌러야 닫는다', async ({ copy }) => {
    const onClose = mock()
    copy()
    render(<IssuedSecret {...PROPS} onClose={onClose} />)
    await act(async () => fireEvent.click(screen.getByRole('button', { name: PROPS.copyLabel })))

    expect(writeText).toHaveBeenLastCalledWith(SECRET)
    expect(screen.getByText(SECRET).tagName).toBe('CODE')
    expect(onClose).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: PROPS.closeLabel }))
    expect(onClose).toHaveBeenCalledTimes(1)
})
