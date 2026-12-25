'use client'
'use no memo'

import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useRef } from 'react'
import { type FieldPath, useForm } from 'react-hook-form'
import { type Badge, badgeSchema } from '@entities/badge/badge-set/badge.schema'

export type BadgeChanges = Partial<Omit<Badge, 'id'>>

const BADGE_FIELDS = badgeSchema.keyof().options

/** Form of one badge. It is filled again only when the badge was changed by something other than this form, so typing is never interrupted. */
export const useBadgeForm = (badge: Badge, onChange: (changes: BadgeChanges) => void) => {
    const knownBadgeRef = useRef(badge)
    const form = useForm<Badge>({ resolver: zodResolver(badgeSchema), defaultValues: badge })

    const { trigger, getValues, reset } = form

    const saveChanges = (changes: BadgeChanges) => {
        knownBadgeRef.current = { ...knownBadgeRef.current, ...changes }
        onChange(changes)
    }

    const saveValidField = async (name: FieldPath<Badge>, select: (values: Badge) => BadgeChanges) => {
        if (await trigger(name)) saveChanges(select(getValues()))
    }

    useEffect(() => {
        if (BADGE_FIELDS.every((field) => badge[field] === knownBadgeRef.current[field])) return

        knownBadgeRef.current = badge
        reset(badge)
    }, [badge, reset])

    return { form, saveChanges, saveValidField }
}
