import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { notifyManager, QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { AiKeyInput, AiKeyStatus } from '@entities/trip/ai/ai.type'
import { type ActionResult, createActionFailure } from '@shared/api/action-result'
import { createSuccessBody } from '@shared/api/api-envelope'
import { ApiError } from '@shared/api/api-error'
import common from '@shared/messages/common/ko.json'
import type { AiProvider } from '@shared/trip/constants/ai'
import messages from '@shared/trip/messages/ko.json'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { mockNextIntl } from '@tests/support/next-intl'

const TEXT = messages.ai
const SAVED: AiKeyStatus[] = [{ provider: 'openai', hint: '1234' }]
const FAILURE = createActionFailure(new ApiError('INTERNAL_ERROR'))

const saveAiKeyAction = mock<(input: AiKeyInput) => Promise<ActionResult<AiKeyStatus>>>()
const deleteAiKeyAction = mock<(provider: AiProvider) => Promise<ActionResult<{ provider: AiProvider }>>>()

mock.module('@entities/trip/ai/ai.action', () => ({
    applyAiProposalAction: mock(),
    createAiJobAction: mock(),
    decideAiProposalAction: mock(),
    deleteAiKeyAction,
    retryAiJobAction: mock(),
    saveAiKeyAction,
}))
mockNextIntl(messages)

const { showError } = setUpFakeToast()
const { AiSettingsWidget } = await import('@widgets/trip/ai-settings/ai-settings-widget')

notifyManager.setScheduler(queueMicrotask)

const renderSettings = (keys: AiKeyStatus[] = []) => render(<AiSettingsWidget keys={keys} />, { wrapper: createQueryWrapper(new QueryClient()) })
const getInput = (provider: string) => screen.getByLabelText<HTMLInputElement>(`${TEXT.key} — ${provider}`)
const getButton = (label: string, provider: string) => screen.getByRole('button', { name: `${label} — ${provider}` })
const type = (provider: string, value: string) => fireEvent.change(getInput(provider), { target: { value } })

const confirmDelete = async () => {
    fireEvent.click(getButton(TEXT.deleteKey, 'OpenAI'))
    await act(async () => fireEvent.click(screen.getByRole('button', { name: messages.common.actions.delete })))
}

beforeEach(() => {
    saveAiKeyAction.mockReset()
    deleteAiKeyAction.mockReset()
})

describe('AiSettingsWidget', () => {
    test('저장한 제공자만 끝 네 자리와 교체, 삭제 버튼을 보인다', () => {
        renderSettings(SAVED)

        expect(screen.getByText(TEXT.configured.replace('{hint}', '1234'))).toBeDefined()
        expect(screen.getAllByText(TEXT.notConfigured)).toHaveLength(2)
        expect(getButton(TEXT.replaceKey, 'OpenAI')).toBeDefined()
        expect(getButton(TEXT.saveKey, 'Anthropic')).toBeDefined()
        expect(screen.queryByRole('button', { name: `${TEXT.deleteKey} — Anthropic` })).toBeNull()
    })

    test('제공자마다 입력을 따로 가지고 저장한 칸만 비운다', async () => {
        saveAiKeyAction.mockResolvedValue(createSuccessBody({ provider: 'anthropic', hint: 'cdef' }))
        renderSettings()
        type('OpenAI', 'openai-key-draft')
        type('Anthropic', '  anthropic-abcdef  ')
        fireEvent.click(getButton(TEXT.saveKey, 'Anthropic'))

        await waitFor(() => expect(getInput('Anthropic').value).toBe(''))
        expect(saveAiKeyAction.mock.calls).toEqual([[{ provider: 'anthropic', key: 'anthropic-abcdef' }]])
        expect(getInput('OpenAI').value).toBe('openai-key-draft')
    })

    test('저장하지 못하면 알리고 입력한 키를 남긴다', async () => {
        saveAiKeyAction.mockResolvedValue(FAILURE)
        renderSettings()
        type('OpenAI', 'openai-key-draft')
        fireEvent.click(getButton(TEXT.saveKey, 'OpenAI'))

        await waitFor(() => expect(showError).toHaveBeenCalledWith(messages.error.internal))
        expect(getInput('OpenAI').value).toBe('openai-key-draft')
    })

    test('공백을 뗀 길이가 모자라면 저장할 수 없고 너무 길면 이유를 보인다', async () => {
        renderSettings()
        type('OpenAI', '  1234567  ')
        expect(getButton(TEXT.saveKey, 'OpenAI').getAttribute('aria-disabled')).toBe('true')
        fireEvent.click(getButton(TEXT.saveKey, 'OpenAI'))

        type('OpenAI', 'a'.repeat(501))
        fireEvent.click(getButton(TEXT.saveKey, 'OpenAI'))
        expect(await screen.findByText(messages.validation.tooLarge)).toBeDefined()
        expect(saveAiKeyAction).not.toHaveBeenCalled()
    })

    test('확인 창에서 삭제를 눌러야 그 제공자의 키를 지운다', async () => {
        deleteAiKeyAction.mockResolvedValue(createSuccessBody({ provider: 'openai' }))
        renderSettings(SAVED)
        fireEvent.click(getButton(TEXT.deleteKey, 'OpenAI'))
        expect(screen.getByText(TEXT.deleteKeyDescription.replace('{provider}', 'OpenAI'))).toBeDefined()
        fireEvent.click(screen.getByRole('button', { name: common.cancel }))
        await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
        expect(deleteAiKeyAction).not.toHaveBeenCalled()

        await confirmDelete()
        await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
        expect(deleteAiKeyAction.mock.calls).toEqual([['openai']])
    })

    test('지우지 못하면 알리고 확인 창을 닫지 않는다', async () => {
        deleteAiKeyAction.mockResolvedValue(FAILURE)
        renderSettings(SAVED)
        await confirmDelete()

        await waitFor(() => expect(showError).toHaveBeenCalledWith(messages.error.internal))
        expect(screen.getByRole('alertdialog')).toBeDefined()
    })
})
