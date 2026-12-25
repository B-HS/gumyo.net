import { afterAll, beforeEach, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { MotionGlobalConfig } from 'motion/react'
import type { FC } from 'react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import type { InfoSectionInput, InfoSectionValues } from '@entities/trip/trip/trip.validate'
import { ApiError } from '@shared/api/api-error'
import ko from '@shared/trip/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'
import { toSavedInfoSections } from '@widgets/trip/trip-editor/trip-editor.mapper'

type SavedInfoSections = { ids: string[]; blockIds: string[][] }

const saveInfoSections = mock<(sections: InfoSectionValues[]) => Promise<SavedInfoSections>>()

mockNextIntl(ko)
mock.module('next/navigation', () => ({ useRouter: () => ({ push: mock() }) }))

const { FormScope } = await import('@features/trip/form/form-scope')
const { useSaveScope } = await import('@features/trip/form/use-save-scope')
const { InfoSectionsForm } = await import('@features/trip/info-sections-form/info-sections-form')

const { infoBlock, infoSection, infoSections } = ko.tripEditor
const SECTION_ID = '11111111-1111-4111-8111-111111111111'
const BLOCK_ID = '22222222-2222-4222-8222-222222222222'
const NEW_SECTION_ID = '33333333-3333-4333-8333-333333333333'
const NEW_BLOCK_ID = '44444444-4444-4444-8444-444444444444'

const DEFAULT_VALUES = [
    {
        id: SECTION_ID,
        title: '준비물',
        isDefaultOpen: false,
        blocks: [{ id: BLOCK_ID, kind: 'paragraph', emphasis: null, text: '여권', linkLabel: null, linkUrl: null }],
    },
] satisfies InfoSectionInput[]

const TestScreen: FC = () => {
    const scope = useSaveScope()

    return (
        <TooltipProvider>
            <FormScope scope={scope}>
                <InfoSectionsForm
                    defaultValues={DEFAULT_VALUES}
                    onSubmit={async (sections) => toSavedInfoSections(sections, await saveInfoSections(sections))}
                />
            </FormScope>
        </TooltipProvider>
    )
}

const press = (name: string, index = 0) => fireEvent.click(screen.getAllByRole('button', { name })[index]!)
const type = (label: string, value: string, index = 0) => fireEvent.change(screen.getAllByLabelText(label)[index]!, { target: { value } })
const countButtons = (name: string) => screen.queryAllByRole('button', { name }).length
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
    saveInfoSections.mockReset().mockImplementation(async (sections) => ({
        ids: sections.map(({ id }) => id ?? NEW_SECTION_ID),
        blockIds: sections.map(({ blocks }) => blocks.map(({ id }) => id ?? NEW_BLOCK_ID)),
    }))
})

test('섹션 삭제는 이름이 보이는 버튼, 블록 삭제는 아이콘 버튼이다', () => {
    render(<TestScreen />)

    expect(screen.getByRole('button', { name: infoSection.removeSection }).textContent).toBe(infoSection.removeSection)
    expect(screen.getByRole('button', { name: infoSection.removeBlock }).textContent).toBe('')
})

test('블록을 더하고 지운다', () => {
    render(<TestScreen />)
    press(infoSection.addBlock)
    expect(countButtons(infoSection.removeBlock)).toBe(2)

    press(infoSection.removeBlock)
    expect(countButtons(infoSection.removeBlock)).toBe(1)
    expect(screen.getByLabelText<HTMLTextAreaElement>(infoBlock.body).value).toBe('')
})

test('섹션을 지우면 빈 안내가 나온다', () => {
    render(<TestScreen />)
    press(infoSection.removeSection)

    expect(screen.queryByText(infoSections.empty)).not.toBeNull()
})

test('새 섹션과 블록을 저장하고 다시 고쳐 저장하면 받은 id 와 새 값을 함께 보낸다', async () => {
    render(<TestScreen />)
    press(infoSections.add)
    type(infoSection.title, '교통', 1)
    fireEvent.click(screen.getAllByRole('switch', { name: infoSection.defaultOpen })[1]!)
    press(infoSection.addBlock, 1)
    type(infoBlock.body, '이코카', 1)
    await save()

    expect(saveInfoSections.mock.lastCall?.[0]).toMatchObject([
        { id: SECTION_ID, title: '준비물', blocks: [{ id: BLOCK_ID, text: '여권' }] },
        { title: '교통', isDefaultOpen: true, blocks: [{ kind: 'paragraph', text: '이코카', emphasis: null, linkUrl: null }] },
    ])

    type(infoBlock.body, '스이카', 1)
    await save()

    expect(saveInfoSections).toHaveBeenCalledTimes(2)
    expect(saveInfoSections.mock.lastCall?.[0]).toMatchObject([
        { id: SECTION_ID, blocks: [{ id: BLOCK_ID }] },
        { id: NEW_SECTION_ID, blocks: [{ id: NEW_BLOCK_ID, text: '스이카' }] },
    ])
})

test('웹 주소가 아닌 링크는 저장하지 않고, 전체 일정 표로 바꿔도 틀린 칸이 보인다', async () => {
    render(<TestScreen />)
    type(infoBlock.linkUrl, 'javascript:alert(1)')
    type(infoBlock.kind, 'day_table')
    expect(screen.queryByLabelText(infoBlock.linkUrl)).toBeNull()

    await save()
    expect(saveInfoSections).not.toHaveBeenCalled()
    expect(screen.getByLabelText(infoBlock.linkUrl).getAttribute('aria-invalid')).toBe('true')

    type(infoBlock.linkUrl, 'https://example.com')
    await save()
    expect(saveInfoSections.mock.lastCall?.[0]).toMatchObject([{ blocks: [{ kind: 'day_table', linkUrl: 'https://example.com' }] }])
})

test('저장이 실패하면 입력이 남는다', async () => {
    saveInfoSections.mockRejectedValue(new ApiError('INTERNAL_ERROR'))
    render(<TestScreen />)
    type(infoSection.title, '짐')
    await save()

    expect(saveInfoSections).toHaveBeenCalledTimes(1)
    expect(screen.getByLabelText<HTMLInputElement>(infoSection.title).value).toBe('짐')
})
