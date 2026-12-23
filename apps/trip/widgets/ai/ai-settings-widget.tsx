'use client'

import { useTranslations } from 'next-intl'
import { useState, type FC } from 'react'
import { deleteAiKeyAction, saveAiKeyAction } from '@/entities/ai/ai.action'
import type { AiKeyStatus } from '@/entities/ai/ai.types'
import { AI_PROVIDERS, AI_PROVIDER_LABELS, type AiProvider } from '@/shared/constant/ai'
import { unwrapActionResult } from '@/shared/lib/action-result'
import { translateMessage } from '@/shared/lib/message-key'
import { CellButton } from '@/shared/ui/cell-button'
import { PageBar } from '@/shared/ui/page-bar'
import { SectionBar } from '@/shared/ui/section-bar'
import { Input } from '@sharpening/core/components/input'

type AiSettingsWidgetProps = { keys: AiKeyStatus[]; isConfigured: boolean }

export const AiSettingsWidget: FC<AiSettingsWidgetProps> = ({ keys: initialKeys, isConfigured }) => {
    const t = useTranslations('ai')
    const tMessage = useTranslations()
    const [keys, setKeys] = useState(initialKeys)
    const [provider, setProvider] = useState<AiProvider>('openai')
    const [secret, setSecret] = useState('')
    const [pending, setPending] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const configured = new Map(keys.map((key) => [key.provider, key]))

    const save = async () => {
        setPending(true)
        setError(null)
        try {
            const result = unwrapActionResult(await saveAiKeyAction({ provider, key: secret }))
            setKeys((current) => [
                ...current.filter((key) => key.provider !== result.provider),
                { provider: result.provider, hint: secret.slice(-4), createdAt: new Date() },
            ])
            setSecret('')
        } catch (reason: unknown) {
            setError(reason instanceof Error ? translateMessage(tMessage, reason.message) : '')
        } finally {
            setPending(false)
        }
    }

    const remove = async (target: AiProvider) => {
        setPending(true)
        setError(null)
        try {
            unwrapActionResult(await deleteAiKeyAction(target))
            setKeys((current) => current.filter((key) => key.provider !== target))
        } catch (reason: unknown) {
            setError(reason instanceof Error ? translateMessage(tMessage, reason.message) : '')
        } finally {
            setPending(false)
        }
    }

    return (
        <div className='flex flex-col gap-px bg-seam'>
            <PageBar title={t('settingsTitle')} description={t('settingsDescription')} />
            {!isConfigured && <p className='bg-destructive/10 p-3 text-sm text-destructive'>{t('encryptionUnavailable')}</p>}
            {error && <p className='bg-destructive/10 p-3 text-sm text-destructive'>{error}</p>}
            {AI_PROVIDERS.map((item) => {
                const saved = configured.get(item)
                return (
                    <section className='flex flex-col gap-px bg-seam' key={item}>
                        <SectionBar
                            title={AI_PROVIDER_LABELS[item]}
                            description={saved ? t('configured', { hint: saved.hint }) : t('notConfigured')}
                        />
                        <div className='flex flex-wrap items-center gap-px bg-seam'>
                            <Input
                                aria-label={`${t('key')} — ${AI_PROVIDER_LABELS[item]}`}
                                className='h-10 min-w-0 flex-1 rounded-none border-0 bg-card px-3 focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset'
                                type='password'
                                value={provider === item ? secret : ''}
                                placeholder={t('keyPlaceholder')}
                                disabled={!isConfigured || pending}
                                onFocus={() => setProvider(item)}
                                onChange={(event) => {
                                    setProvider(item)
                                    setSecret(event.target.value)
                                }}
                            />
                            <CellButton
                                type='button'
                                tone='primary'
                                disabled={!isConfigured || pending || provider !== item || secret.length < 8}
                                onClick={save}>
                                {saved ? t('replaceKey') : t('saveKey')}
                            </CellButton>
                            {saved && (
                                <CellButton type='button' tone='destructive' disabled={pending} onClick={() => remove(item)}>
                                    {t('deleteKey')}
                                </CellButton>
                            )}
                        </div>
                    </section>
                )
            })}
        </div>
    )
}
