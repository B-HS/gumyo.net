'use client'

import { X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useEffect, useId, useRef, useState, type ClipboardEvent, type FC, type KeyboardEvent } from 'react'
import { Popover, PopoverContent } from '@sharpening/core/components/popover'
import { cn } from '@sharpening/core/lib/cn'
import type { EmailAddress } from '@entities/mailbox/mailbox.schema'
import { COARSE_POINTER_TOUCH_TARGET } from '@shared/constants/touch-target'
import { isConfirmEnter } from '@shared/lib/keyboard'
import { parseRecipientList, RECIPIENT_SEPARATOR_PATTERN } from '@shared/mail/lib/email'
import { PopoverAnchor } from '@shared/mail/ui/popover-anchor'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

const MAX_SUGGESTIONS = 8
const BLUR_CLOSE_DELAY_MS = 150

export type RecipientInputProps = {
    value: EmailAddress[]
    suggestions: EmailAddress[]
    onChange: (value: EmailAddress[]) => void
    onPendingTextChange?: (hasPendingText: boolean) => void
    placeholder?: string
    id?: string
}

export const RecipientInput: FC<RecipientInputProps> = ({ value, suggestions, onChange, onPendingTextChange, placeholder, id }) => {
    const anchorRef = useRef<HTMLDivElement>(null)
    const listRef = useRef<HTMLDivElement>(null)
    const [inputValue, setInputValue] = useState('')
    const [hasInvalidText, setHasInvalidText] = useState(false)
    const [isFocused, setIsFocused] = useState(false)
    const [highlightedIndex, setHighlightedIndex] = useState(-1)
    const listId = useId()
    const t = useTranslations('mail')

    const updateInputValue = (nextValue: string) => {
        setInputValue(nextValue)
        onPendingTextChange?.(nextValue.trim().length > 0)
    }

    const commitText = (raw: string) => {
        const { valid, invalid } = parseRecipientList(raw)
        const knownAddresses = new Set(value.map((v) => v.address.toLowerCase()))
        const additions = valid
            .filter((recipient) => {
                const key = recipient.address.toLowerCase()
                if (knownAddresses.has(key)) return false
                knownAddresses.add(key)
                return true
            })
            .map((recipient) =>
                recipient.name ? recipient : (suggestions.find((s) => s.address.toLowerCase() === recipient.address.toLowerCase()) ?? recipient),
            )
        if (additions.length > 0) onChange([...value, ...additions])
        updateInputValue(invalid.join(', '))
        setHasInvalidText(invalid.length > 0)
    }

    const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
        const pasted = e.clipboardData.getData('text')
        if (!RECIPIENT_SEPARATOR_PATTERN.test(pasted)) return
        e.preventDefault()
        const start = e.currentTarget.selectionStart ?? inputValue.length
        const end = e.currentTarget.selectionEnd ?? inputValue.length
        commitText(`${inputValue.slice(0, start)}${pasted}${inputValue.slice(end)}`)
    }

    const removeEmail = (address: string) => {
        onChange(value.filter((v) => v.address !== address))
    }

    const filteredSuggestions = (() => {
        const excluded = new Set(value.map((v) => v.address.toLowerCase()))
        const base = suggestions.filter((s) => !excluded.has(s.address.toLowerCase()))

        if (!inputValue) return base.slice(0, MAX_SUGGESTIONS)

        return base
            .filter((s) => s.address.toLowerCase().includes(inputValue.toLowerCase()) || s.name?.toLowerCase().includes(inputValue.toLowerCase()))
            .slice(0, MAX_SUGGESTIONS)
    })()

    const showDropdown = isFocused && filteredSuggestions.length > 0
    const getOptionId = (index: number) => `${listId}-option-${index}`
    const activeOptionId =
        showDropdown && highlightedIndex >= 0 && highlightedIndex < filteredSuggestions.length ? getOptionId(highlightedIndex) : undefined

    const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'ArrowDown' && showDropdown) {
            e.preventDefault()
            setHighlightedIndex((prev) => (prev + 1) % filteredSuggestions.length)
            return
        }
        if (e.key === 'ArrowUp' && showDropdown) {
            e.preventDefault()
            setHighlightedIndex((prev) => (prev <= 0 ? filteredSuggestions.length - 1 : prev - 1))
            return
        }
        if (e.key === 'Escape' && showDropdown) {
            e.preventDefault()
            setIsFocused(false)
            return
        }
        if (e.key === 'Enter') {
            e.preventDefault()
            if (!isConfirmEnter(e)) return
            if (highlightedIndex >= 0 && highlightedIndex < filteredSuggestions.length) {
                commitText(filteredSuggestions[highlightedIndex].address)
                setHighlightedIndex(-1)
            } else if (inputValue.trim()) {
                commitText(inputValue)
            }
            return
        }
        if (e.key === ',' && inputValue.trim()) {
            e.preventDefault()
            commitText(inputValue)
            return
        }
        if (e.key === 'Backspace' && !inputValue && value.length > 0) {
            onChange(value.slice(0, -1))
        }
    }

    const handleSuggestionsOpenChange = (nextOpen: boolean) => {
        if (!nextOpen) setIsFocused(false)
    }

    const keepOpenForAnchorInteraction = (e: Event) => {
        if (e.target instanceof Node && anchorRef.current?.contains(e.target)) e.preventDefault()
    }

    useEffect(() => {
        if (highlightedIndex < 0 || !listRef.current) return
        const items = listRef.current.querySelectorAll('[data-suggestion-item]')
        items[highlightedIndex]?.scrollIntoView({ block: 'nearest' })
    }, [highlightedIndex])

    return (
        <Popover open={showDropdown} onOpenChange={handleSuggestionsOpenChange}>
            <PopoverAnchor asChild>
                <div ref={anchorRef} className='flex min-h-9 w-full min-w-0 flex-wrap items-center gap-1 py-1.5 pe-3 pointer-coarse:gap-y-5'>
                    {value.map((addr) => (
                        <span
                            key={addr.address}
                            className='inline-flex h-6 max-w-full min-w-0 items-center gap-1 rounded-[var(--sp-radius-control)] border border-border bg-muted ps-1.5 pe-0.5 text-2xs leading-none font-medium text-foreground'>
                            <span className='truncate leading-normal'>{addr.name || addr.address}</span>
                            <button
                                type='button'
                                aria-label={t('removeRecipient', { name: addr.name || addr.address })}
                                className={`relative inline-flex size-4 shrink-0 items-center justify-center rounded-[var(--sp-radius-thumb)] text-muted-foreground transition-colors hover:bg-background hover:text-foreground ${COARSE_POINTER_TOUCH_TARGET}`}
                                onClick={() => removeEmail(addr.address)}>
                                <X aria-hidden='true' className='block size-3' />
                            </button>
                        </span>
                    ))}
                    <input
                        id={id}
                        role='combobox'
                        aria-autocomplete='list'
                        aria-expanded={showDropdown}
                        aria-controls={showDropdown ? listId : undefined}
                        aria-activedescendant={activeOptionId}
                        autoComplete='new-password'
                        className='h-6 min-w-16 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground aria-invalid:text-destructive'
                        placeholder={value.length === 0 ? placeholder : undefined}
                        value={inputValue}
                        aria-invalid={hasInvalidText || undefined}
                        onChange={(e) => {
                            updateInputValue(e.target.value)
                            setHasInvalidText(false)
                            setHighlightedIndex(-1)
                        }}
                        onKeyDown={handleKeyDown}
                        onPaste={handlePaste}
                        onFocus={() => setIsFocused(true)}
                        onBlur={() => {
                            setTimeout(() => setIsFocused(false), BLUR_CLOSE_DELAY_MS)
                            if (inputValue.trim()) commitText(inputValue)
                        }}
                    />
                </div>
            </PopoverAnchor>
            <PopoverContent
                align='start'
                className='w-(--radix-popover-trigger-width) p-0'
                onOpenAutoFocus={(e) => e.preventDefault()}
                onCloseAutoFocus={(e) => e.preventDefault()}
                onInteractOutside={keepOpenForAnchorInteraction}>
                <ScrollFrame className='max-h-48'>
                    <div ref={listRef} id={listId} role='listbox' aria-label={t('recipientSuggestions')} className='p-1'>
                        {filteredSuggestions.map((s, i) => (
                            <div
                                key={s.address}
                                id={getOptionId(i)}
                                role='option'
                                aria-selected={i === highlightedIndex}
                                tabIndex={-1}
                                data-suggestion-item
                                className={cn(
                                    'flex h-7 w-full cursor-default items-center gap-2 rounded-[var(--sp-radius-control)] px-2 text-xs leading-none select-none',
                                    i === highlightedIndex && 'bg-muted text-foreground',
                                )}
                                onMouseEnter={() => setHighlightedIndex(i)}
                                onMouseDown={(e) => {
                                    e.preventDefault()
                                    commitText(s.address)
                                    setHighlightedIndex(-1)
                                }}>
                                {s.name ? (
                                    <>
                                        <span className='min-w-0 shrink truncate leading-normal font-medium'>{s.name}</span>
                                        <span className='min-w-0 flex-1 truncate leading-normal text-muted-foreground'>{s.address}</span>
                                    </>
                                ) : (
                                    <span className='min-w-0 truncate leading-normal'>{s.address}</span>
                                )}
                            </div>
                        ))}
                    </div>
                </ScrollFrame>
            </PopoverContent>
        </Popover>
    )
}
