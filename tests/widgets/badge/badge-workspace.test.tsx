import { afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test'
import { notifyManager, QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { removeStoredValue } from '@shared/hooks/use-stored-value'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'

const { showSuccess, showError } = setUpFakeToast()
const { BadgeWorkspace } = await import('@widgets/badge/badge-workspace/badge-workspace.client')

notifyManager.setScheduler(queueMicrotask)

const STORAGE_KEY = 'badge:set:v1'
const STARTER_NAMES = ['Edit TypeScript', 'Edit JavaScript', 'Edit React', 'Edit Svelte', 'Edit Next', 'Edit Docker']

const writeText = spyOn(navigator.clipboard, 'writeText')
const answerImage = async () => new Response('image', { headers: { 'Cache-Control': 'public, max-age=31536000, immutable' } })
const fetchImage = spyOn(globalThis, 'fetch')

let queryClient: QueryClient

const getReadme = () => within(screen.getByRole('region', { name: 'README.md' }))
const getNames = () =>
    getReadme()
        .queryAllByRole('button')
        .map((button) => button.getAttribute('aria-label'))
const getSelectedName = () => getReadme().getByRole('button', { pressed: true }).getAttribute('aria-label')
const press = (name: string) => act(async () => fireEvent.click(screen.getByRole('button', { name })))

const renderWorkspace = async () => {
    const Wrapper = createQueryWrapper(queryClient)
    await act(async () =>
        render(
            <Wrapper>
                <TooltipProvider>
                    <BadgeWorkspace />
                </TooltipProvider>
            </Wrapper>,
        ),
    )
}

beforeEach(() => {
    window.localStorage.clear()
    removeStoredValue(STORAGE_KEY)
    queryClient = new QueryClient()
    writeText.mockReset().mockResolvedValue()
    fetchImage.mockReset().mockImplementation(Object.assign(answerImage, { preconnect: () => undefined }))
})

afterEach(() => queryClient.clear())

describe('묶음 만들기', () => {
    test('아이콘을 더하고 고친 뒤 모두 복사한다', async () => {
        await renderWorkspace()
        expect(getNames()).toEqual(STARTER_NAMES)

        fireEvent.change(screen.getByRole('searchbox', { name: 'Find an icon' }), { target: { value: 'vue' } })
        await press('Vue')
        expect(getNames()).toEqual([...STARTER_NAMES, 'Edit Vue'])
        expect(getSelectedName()).toBe('Edit Vue')

        await act(async () => fireEvent.change(screen.getByLabelText('Text'), { target: { value: 'Vue 3' } }))
        await press('Copy all')
        const names = [...(writeText.mock.lastCall?.[0].matchAll(/alt="([^"]*)"/g) ?? [])].map(([, name]) => name)
        expect(names).toEqual(['TypeScript', 'JavaScript', 'React', 'Svelte', 'Next', 'Docker', 'Vue 3'])
        expect(showSuccess).toHaveBeenCalledWith('Copied 7 badges')
    })

    test('복사하지 못하면 알린다', async () => {
        writeText.mockRejectedValue(new Error('denied'))
        await renderWorkspace()
        await press('Copy all')

        expect(showError).toHaveBeenCalledWith('Could not copy the badges')
        expect(showSuccess).not.toHaveBeenCalled()
    })
})

describe('지우기와 처음으로', () => {
    test('지우면 옆 배지를 고르고 초점은 지우기 버튼에 남는다', async () => {
        await renderWorkspace()
        await act(async () => fireEvent.click(getReadme().getByRole('button', { name: 'Edit Next' })))
        const deleteButton = screen.getByRole('button', { name: 'Delete' })
        act(() => deleteButton.focus())

        await press('Delete')
        expect(getSelectedName()).toBe('Edit Docker')
        await press('Delete')
        expect(getSelectedName()).toBe('Edit Svelte')
        expect(document.activeElement).toBe(deleteButton)
    })

    test('마지막 배지를 지우면 아이콘 찾기로 초점을 옮긴다', async () => {
        await renderWorkspace()
        await STARTER_NAMES.reduce(async (previous) => {
            await previous
            await press('Delete')
        }, Promise.resolve())

        expect(getNames()).toEqual([])
        screen.getByText('Pick an icon to add your first badge')
        expect(document.activeElement).toBe(screen.getByRole('searchbox', { name: 'Find an icon' }))
        expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Copy all' }).disabled).toBe(true)
    })

    test('고친 묶음은 물어본 뒤에만 되돌린다', async () => {
        await renderWorkspace()
        await press('Start over')
        expect(screen.queryByRole('alertdialog')).toBeNull()

        await press('Delete')
        await press('Start over')
        await act(async () => fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Cancel' })))
        expect(getNames()).toEqual(STARTER_NAMES.slice(1))

        await press('Start over')
        await act(async () => fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Start over' })))
        expect(getNames()).toEqual(STARTER_NAMES)
        expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull()
    })
})
