import { expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import { AiEmpty } from '@features/mail/ai-status/ai-empty'
import { MailIntlWrapper } from '@tests/support/mail/mail-wrapper'

test('읽을 메일이 있을 때만 제안을 보이고 누르면 그 글을 넘긴다', () => {
    const onSelectSuggestion = mock()
    const { rerender } = render(<AiEmpty hasContext={false} onSelectSuggestion={onSelectSuggestion} />, { wrapper: MailIntlWrapper })
    expect(screen.queryAllByRole('button')).toEqual([])
    expect(screen.queryByText('Select a mail or folder first.')).not.toBeNull()

    rerender(<AiEmpty hasContext onSelectSuggestion={onSelectSuggestion} />)
    expect(screen.getAllByRole('button').length).toBe(4)
    fireEvent.click(screen.getByRole('button', { name: 'Draft a reply' }))
    expect(onSelectSuggestion).toHaveBeenCalledWith('Draft a reply')
})
