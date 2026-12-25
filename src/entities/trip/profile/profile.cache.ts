import 'server-only'
import { cache } from 'react'
import { findProfileByUsername } from '@entities/trip/profile/profile.repository'

export const getProfileByUsername = cache(findProfileByUsername)
