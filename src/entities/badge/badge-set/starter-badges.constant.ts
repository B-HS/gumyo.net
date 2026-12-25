import type { Badge } from '@entities/badge/badge-set/badge.schema'
import { createBadgeWithId } from '@entities/badge/badge-set/badge-set'

export const STARTER_BADGES: readonly Badge[] = [
    { ...createBadgeWithId('starter-ts', 'ts', 250), backgroundColor: '#007aff' },
    createBadgeWithId('starter-js', 'js', 250),
    createBadgeWithId('starter-react', 'react', 150),
    createBadgeWithId('starter-svelte', 'svelte', 170),
    { ...createBadgeWithId('starter-next', 'next', 150), text: 'Next' },
    createBadgeWithId('starter-docker', 'docker', 180),
]
