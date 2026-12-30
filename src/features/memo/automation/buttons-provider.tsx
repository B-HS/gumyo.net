'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { type FC, type PropsWithChildren, useState } from 'react'
import { toast } from 'sonner'
import { type BlockPosition, automationApi } from '@entities/memo/automation/automation.api'
import { automationsQueryOptions } from '@entities/memo/automation/automation.query'
import type { ActionOf, Automation, InsertPlace } from '@entities/memo/automation/automation.schema'
import { type ButtonPress, ButtonsContext, getPressKey } from '@features/memo/automation/buttons-context'
import { openAddress } from '@features/memo/automation/open-address'
import { useMemoStore } from '@features/memo/memo-store/use-memo-store'
import { useSendEverything } from '@features/memo/memo-store/use-send-everything'
import { getErrorMessage } from '@shared/api/api-error'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'

type Question = { text: string; answer: (isYes: boolean) => void }

const listActions = <Type extends Automation['actions'][number]['type']>({ actions }: Automation, type: Type) =>
    actions.filter((action): action is ActionOf<Type> => action.type === type)

/** Those that go to the same block push the one before down, so the last of them goes in first. */
const listInsertions = (automation: Automation) => {
    const insertions = listActions(automation, 'insert')
    return [...insertions.filter(({ place }) => place !== 'end').toReversed(), ...insertions.filter(({ place }) => place === 'end')]
}

const findPosition = (place: InsertPlace, block: ButtonPress['block']): BlockPosition => {
    if (place === 'start' || place === 'end') return place
    const id = place === 'above' ? block?.previousId : block?.id
    if (typeof id === 'string') return { after: id }
    return place === 'above' ? 'start' : 'end'
}

/** Does what the buttons say, wherever they stand. The hub does its part, and what needs a screen happens here: asking, opening and writing into the text. */
export const ButtonsProvider: FC<PropsWithChildren> = ({ children }) => {
    const [running, setRunning] = useState<ReadonlySet<string>>(new Set())
    const [question, setQuestion] = useState<Question | null>(null)

    const t = useTranslations('memo.automation')
    const tMemo = useTranslations('memo')
    const queryClient = useQueryClient()
    const store = useMemoStore()
    const sendEverything = useSendEverything()

    const ask = (text: string) => new Promise<boolean>((resolve) => setQuestion({ text, answer: resolve }))

    const askAll = async (automation: Automation) => {
        for (const { text } of listActions(automation, 'confirm')) {
            if (!(await ask(text))) return false
        }
        return true
    }

    const open = (address: string) => {
        const outcome = openAddress(address)
        if (outcome === 'wrong') toast.error(t('openWrong', { address }))
        if (outcome === 'held') toast(t('openHeld', { address }), { action: { label: t('openNow'), onClick: () => void openAddress(address) } })
    }

    const carryOut = async (automation: Automation, { pageId, rowId, block }: ButtonPress) => {
        /** The hub works on what it knows, so what was just written goes there first. */
        await sendEverything()
        await automationApi.run(automation.id, rowId)
        listActions(automation, 'open').forEach(({ address }) => open(address))
        for (const { markdown, place } of rowId === null ? listInsertions(automation) : [])
            await automationApi.insert(pageId, markdown, findPosition(place, block))
        await store.sync()
    }

    const press = async (pressed: ButtonPress) => {
        const key = getPressKey(pressed)
        if (running.has(key)) return
        if (!navigator.onLine) {
            toast.error(t('needsConnection'))
            return
        }
        setRunning((former) => new Set([...former, key]))
        try {
            const automations = await queryClient.fetchQuery(automationsQueryOptions(pressed.pageId))
            const automation = automations.find(({ id }) => id === pressed.automationId)
            if (automation === undefined) toast.error(t('gone'))
            else if (automation.actions.length === 0) toast(t('nothingYet'))
            else if (await askAll(automation)) await carryOut(automation, pressed)
        } catch (error) {
            void queryClient.invalidateQueries({ queryKey: automationsQueryOptions(pressed.pageId).queryKey })
            toast.error(
                getErrorMessage(
                    error,
                    {
                        MEMO_AUTOMATION_NOT_FOUND: t('gone'),
                        MEMO_NOT_ALLOWED: t('noRights'),
                        MEMO_PAGE_NOT_FOUND: t('pageGone'),
                        MEMO_SOURCE_NOT_FOUND: t('sourceGone'),
                        MEMO_WEBHOOK_NOT_FOUND: t('webhookGone'),
                        MEMO_FORMULA_INVALID: t('formulaWrong'),
                        MEMO_FILTER_INVALID: t('valueWrong'),
                        MEMO_VALUE_INVALID: t('valueWrong'),
                    },
                    t('runFailed'),
                ),
            )
        } finally {
            setRunning((former) => new Set([...former].filter((other) => other !== key)))
        }
    }

    const answer = (isYes: boolean) => {
        question?.answer(isYes)
        setQuestion(null)
    }

    return (
        <ButtonsContext value={{ press: (pressed) => void press(pressed), running }}>
            {children}
            <ConfirmDialog
                open={question !== null}
                title={t('confirmTitle')}
                description={question?.text ?? ''}
                cancelLabel={tMemo('cancel')}
                confirmLabel={t('goOn')}
                onConfirm={() => answer(true)}
                onOpenChange={(isOpen) => !isOpen && answer(false)}
            />
        </ButtonsContext>
    )
}
