'use client'

import { useEffect, useRef, useState } from 'react'
import type { MemoProperty } from '@entities/memo/database/database.schema'
import { transferApi } from '@entities/memo/transfer/transfer.api'
import { createFillMessages, FILL_BATCH, type FilledCell, type FillRow, readFillAnswer } from '@features/memo/ai-writing/fill-task'
import { askAi } from '@features/memo/ai-writing/use-ai-answer'
import type { AiChoice } from '@features/memo/ask/ai-choice'

export type AiFill = { status: 'idle' | 'filling' | 'done'; doneCount: number; cells: readonly FilledCell[]; error: unknown }

type FillOptions = { choice: AiChoice; property: MemoProperty; instruction: string; rows: readonly FillRow[]; withText: boolean }

const IDLE: AiFill = { status: 'idle', doneCount: 0, cells: [], error: null }

/** A page whose text cannot be read is asked about without it. */
const readText = (pageId: string, signal: AbortSignal) => transferApi.readMarkdown(pageId, signal).catch(() => '')

/** Asks for the values of many rows, some at a time. What has come stays when it is stopped or fails. */
export const useAiFill = () => {
    const controllerRef = useRef<AbortController | null>(null)
    const [fill, setFill] = useState(IDLE)

    const stop = () => {
        controllerRef.current?.abort()
        setFill((current) => (current.status === 'filling' ? { ...current, status: 'done' } : current))
    }

    const start = async ({ choice, property, instruction, rows, withText }: FillOptions) => {
        controllerRef.current?.abort()
        const controller = new AbortController()
        controllerRef.current = controller
        const { signal } = controller
        setFill({ ...IDLE, status: 'filling' })
        try {
            for (let from = 0; from < rows.length; from += FILL_BATCH) {
                const batch = rows.slice(from, from + FILL_BATCH)
                const asked = withText ? await Promise.all(batch.map(async (row) => ({ ...row, text: await readText(row.id, signal) }))) : batch
                const answer = { text: '' }
                const onDelta = (text: string) => {
                    answer.text += text
                }
                await askAi(choice, createFillMessages(property, instruction, asked), { signal, onDelta })
                if (signal.aborted) return
                const cells = readFillAnswer(property, batch, answer.text)
                setFill((current) => ({ ...current, doneCount: from + batch.length, cells: [...current.cells, ...cells] }))
            }
            setFill((current) => ({ ...current, status: 'done' }))
        } catch (error) {
            if (!signal.aborted) setFill((current) => ({ ...current, status: 'done', error }))
        }
    }

    useEffect(() => () => controllerRef.current?.abort(), [])

    return { fill, start, stop }
}
