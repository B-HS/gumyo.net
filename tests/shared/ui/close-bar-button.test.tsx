import { expect, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from '@sharpening/core/components/dialog'
import { CloseBarButton } from '@shared/ui/close-bar-button'

const LABEL = '닫기'

const renderDialog = () =>
    render(
        <Dialog defaultOpen>
            <DialogContent hasCloseButton={false}>
                <DialogTitle>제목</DialogTitle>
                <DialogDescription>설명</DialogDescription>
                <DialogClose asChild>
                    <CloseBarButton label={LABEL} />
                </DialogClose>
            </DialogContent>
        </Dialog>,
    )

test('대화상자의 닫기 칸으로 쓸 수 있다', () => {
    renderDialog()
    fireEvent.click(screen.getByRole('button', { name: LABEL }))

    expect(screen.queryByRole('dialog')).toBeNull()
})

test('닫기 칸에 초점이 있어도 Escape 한 번으로 닫히고 툴팁이 뜨지 않는다', () => {
    renderDialog()
    screen.getByRole('button', { name: LABEL }).focus()
    expect(screen.queryByRole('tooltip')).toBeNull()

    fireEvent.keyDown(screen.getByRole('button', { name: LABEL }), { key: 'Escape' })

    expect(screen.queryByRole('dialog')).toBeNull()
})
