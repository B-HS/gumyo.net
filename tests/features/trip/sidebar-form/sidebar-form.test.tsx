import { afterAll, beforeEach, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { MotionGlobalConfig } from 'motion/react'
import type { FC } from 'react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import type { SidebarInput, SidebarValues } from '@entities/trip/trip/trip.validate'
import ko from '@shared/trip/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(ko)
mock.module('next/navigation', () => ({ useRouter: () => ({ push: mock() }) }))

const { FormScope } = await import('@features/trip/form/form-scope')
const { useSaveScope } = await import('@features/trip/form/use-save-scope')
const { SidebarForm } = await import('@features/trip/sidebar-form/sidebar-form')

const { sidebar } = ko.tripEditor
const DEFAULT_VALUES = { sidebarNote: null, links: [] } satisfies SidebarInput
const LINK_ID = '11111111-1111-4111-8111-111111111111'

const saveSidebar = mock<(values: SidebarValues) => Promise<SidebarInput>>()

const TestScreen: FC = () => (
    <TooltipProvider>
        <FormScope scope={useSaveScope()}>
            <SidebarForm defaultValues={DEFAULT_VALUES} onSubmit={saveSidebar} />
        </FormScope>
    </TooltipProvider>
)

const getField = (label: string) => screen.getByRole<HTMLInputElement>('textbox', { name: label })
const type = (label: string, value: string) => fireEvent.change(getField(label), { target: { value } })
const press = (label: string) => fireEvent.click(screen.getByRole('button', { name: label }))
const save = () =>
    act(async () => {
        fireEvent.keyDown(document.body, { key: 's', ctrlKey: true })
        await Bun.sleep(0)
    })

afterAll(() => {
    MotionGlobalConfig.skipAnimations = false
})

beforeEach(() => {
    MotionGlobalConfig.skipAnimations = true
    saveSidebar.mockReset().mockImplementation(async (values) => ({ ...values, links: values.links.map((link) => ({ ...link, id: LINK_ID })) }))
})

test('바꾸기 전에는 저장하지 않고, 링크를 넣었다 지우면 빈 안내로 돌아간다', async () => {
    render(<TestScreen />)
    expect(screen.queryByText(sidebar.empty)).not.toBeNull()
    await save()
    expect(saveSidebar).not.toHaveBeenCalled()

    press(sidebar.add)
    expect(screen.queryByText(sidebar.empty)).toBeNull()
    press(sidebar.remove)
    expect(screen.queryByText(sidebar.empty)).not.toBeNull()
})

test('소개 문구와 링크를 함께 저장하고, 다시 저장하면 받은 id 를 보낸다', async () => {
    render(<TestScreen />)
    type(sidebar.introLabel, '예매 링크를 모아 두었습니다.')
    press(sidebar.add)
    type(sidebar.label, '공식 예매')
    type(sidebar.url, 'https://ticket.example.com')
    await save()

    const link = { label: '공식 예매', url: 'https://ticket.example.com', description: null }
    expect(saveSidebar.mock.calls).toEqual([[{ sidebarNote: '예매 링크를 모아 두었습니다.', links: [link] }]])

    type(sidebar.description, '현장 수령')
    await save()
    expect(saveSidebar.mock.lastCall).toEqual([
        { sidebarNote: '예매 링크를 모아 두었습니다.', links: [{ ...link, id: LINK_ID, description: '현장 수령' }] },
    ])
})

test('안전하지 않은 링크는 주소 칸에 오류를 보이고 저장하지 않는다', async () => {
    render(<TestScreen />)
    press(sidebar.add)
    type(sidebar.label, '안내')
    type(sidebar.url, 'javascript:alert(1)')
    await save()

    expect(getField(sidebar.url).getAttribute('aria-invalid')).toBe('true')
    expect(saveSidebar).not.toHaveBeenCalled()
})
