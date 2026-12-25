import 'server-only'
import { cache } from 'react'
import { findBlockedIdsForUser } from '@entities/trip/community/block.repository'
import { findBoardByKey, findPostDetail } from '@entities/trip/community/post.repository'

export const getBoardByKey = cache(findBoardByKey)

export const getPostDetail = cache(findPostDetail)

export const getBlockedIds = cache(findBlockedIdsForUser)
