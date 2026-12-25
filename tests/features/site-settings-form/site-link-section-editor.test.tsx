import { describe, expect, test } from 'bun:test'
import { zodResolver } from '@hookform/resolvers/zod'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { FC } from 'react'
import { useForm } from 'react-hook-form'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { SiteLinkSectionEditor } from '@features/site-settings-form/site-link-section-editor.client'
import { siteSettingsFormSchema, type SiteSettingsFormValues, toSiteSettingsFormValues } from '@features/site-settings-form/site-settings-form.schema'
import { SITE_SETTINGS, SITE_SETTINGS_LABELS } from '@tests/support/site-settings-form'

type SectionSampleProps = { about?: SiteSettingsFormValues['about']; linkDetailPath?: string }

const VALUES = toSiteSettingsFormValues(SITE_SETTINGS)
const { errors, links } = SITE_SETTINGS_LABELS

const SectionSample: FC<SectionSampleProps> = ({ about = VALUES.about, linkDetailPath }) => {
    const { control, handleSubmit } = useForm<SiteSettingsFormValues>({
        resolver: zodResolver(siteSettingsFormSchema),
        defaultValues: { ...VALUES, about },
        shouldFocusError: false,
    })

    return (
        <TooltipProvider>
            <SiteLinkSectionEditor
                control={control}
                section='about'
                eyebrow='ABOUT'
                title='소개'
                labels={links}
                errorLabels={errors}
                linkDetailPath={linkDetailPath}
            />
            <button type='button' onClick={handleSubmit(() => undefined)}>
                검사
            </button>
        </TooltipProvider>
    )
}

const createRows = (count: number) =>
    Array.from({ length: count }, (_, index) => ({ ...VALUES.about[0], rowKey: `link-${index + 1}`, linkId: index + 1 }))
const getButton = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name })
const press = (name: string) => act(async () => fireEvent.click(getButton(name)))
const readLabels = () => screen.getAllByRole<HTMLInputElement>('textbox', { name: / 이름$/ }).map(({ value }) => value)
const readAlerts = () => screen.queryAllByRole('alert').map(({ textContent }) => textContent)
const readCount = () => document.querySelector('[data-slot=count-text]')?.textContent

describe('SiteLinkSectionEditor', () => {
    test('추가하면 새 줄의 이름 칸으로 초점이 간다', async () => {
        render(<SectionSample />)
        await press('소개 링크 추가')

        expect(readLabels()).toEqual(['코드 저장소', '메일', ''])
        expect([document.activeElement?.getAttribute('name'), readCount()]).toEqual(['about.2.label', '3개'])
    })

    test('순서를 바꾸고 처음과 끝에서는 막되 초점을 남긴다', async () => {
        const isBlocked = (name: string) => getButton(name).getAttribute('aria-disabled') === 'true'
        render(<SectionSample />)
        expect(['소개 1번 위로', '소개 1번 아래로', '소개 2번 위로', '소개 2번 아래로'].map(isBlocked)).toEqual([true, false, false, true])

        getButton('소개 1번 아래로').focus()
        await press('소개 1번 아래로')
        expect(readLabels()).toEqual(['메일', '코드 저장소'])
        expect(document.activeElement?.getAttribute('aria-label')).toBe('소개 2번 아래로')

        await press('소개 2번 아래로')
        await press('소개 1번 위로')
        expect(readLabels()).toEqual(['메일', '코드 저장소'])
    })

    test('삭제는 줄을 남겨 두고 되돌릴 수 있다', async () => {
        render(<SectionSample />)
        await press('소개 1번 삭제')

        const input = screen.getByRole<HTMLInputElement>('textbox', { name: '소개 1번 이름' })
        expect([input.disabled, readCount(), getButton('소개 1번 숨기기').disabled]).toEqual([true, '1개', true])
        expect(screen.getByText('삭제 예정')).toBeDefined()

        await press('소개 1번 삭제 되돌리기')
        expect([input.disabled, readCount()]).toEqual([false, '2개'])
    })

    test('숨기기 버튼은 다음에 할 일을 이름으로 말한다', async () => {
        render(<SectionSample />)
        await press('소개 1번 숨기기')

        expect(screen.queryAllByRole('button', { name: /^소개 1번 (숨기기|보이기)$/ }).map((button) => button.getAttribute('aria-label'))).toEqual([
            '소개 1번 보이기',
        ])
    })

    test('아이콘 상자의 이름에 지금 고른 값이 들어 있다', () => {
        render(<SectionSample />)

        expect(screen.getAllByRole('combobox').map((box) => box.getAttribute('aria-label'))).toEqual([
            '소개 1번 아이콘, github',
            '소개 2번 아이콘, mail',
        ])
    })

    test('한도에 닿으면 더하지 못하고, 넘는 동안에만 초점을 받을 수 있는 오류를 보인다', async () => {
        const { unmount } = render(<SectionSample about={createRows(30)} />)
        expect([getButton('소개 링크 추가').disabled, readAlerts()]).toEqual([true, []])
        unmount()

        render(<SectionSample about={createRows(31)} />)
        const { tabIndex, dataset } = screen.getByRole('alert')
        expect([readAlerts(), tabIndex, 'sectionError' in dataset]).toEqual([['링크는 30개까지입니다'], -1, true])

        await press('소개 1번 삭제')
        expect(readAlerts()).toEqual([])
    })

    test('틀린 줄을 삭제하면 그 줄의 오류를 보이지 않는다', async () => {
        render(<SectionSample about={[{ ...VALUES.about[0], label: '', href: '' }]} />)
        await press('검사')
        await waitFor(() => expect(readAlerts()).toEqual(['이름을 입력해 주세요', '주소를 입력해 주세요']))

        await press('소개 1번 삭제')
        expect([readAlerts(), document.querySelectorAll('[aria-invalid]').length]).toEqual([[], 0])
    })

    test('상세 주소를 주면 저장된 줄에만 상세로 가는 칸이 있다', async () => {
        const readDetails = () => screen.queryAllByRole('link').map((link) => [link.getAttribute('aria-label'), link.getAttribute('href')])
        const { unmount } = render(<SectionSample />)
        expect(readDetails()).toEqual([])
        unmount()

        render(<SectionSample linkDetailPath='/links' />)
        await press('소개 링크 추가')
        expect(readDetails()).toEqual([
            ['소개 1번 상세', '/links/1'],
            ['소개 2번 상세', '/links/2'],
        ])
    })

    test('링크가 없으면 안내를 보인다', () => {
        render(<SectionSample about={[]} />)

        expect([screen.getByText('링크가 없습니다').closest('[data-slot=empty-state]') !== null, screen.queryAllByRole('list').length]).toEqual([
            true,
            0,
        ])
    })
})
