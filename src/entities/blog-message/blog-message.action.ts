'use server'

import { z } from 'zod'
import { BLOG_MESSAGE_CACHE_TAG } from '@entities/blog-message/blog-message.constant'
import {
    adminMessageDeleteApiSchema,
    adminMessageRestoreApiSchema,
    messageCreateApiSchema,
    type MessageCreateRequest,
    messageCreateRequestSchema,
    messageDeleteApiSchema,
    messageIdSchema,
} from '@entities/blog-message/blog-message.schema'
import { runHubAction } from '@shared/api/run-hub-action'

const messageTargetSchema = z.object({ messageId: messageIdSchema })

const createMessageTags = () => [BLOG_MESSAGE_CACHE_TAG]

export const createMessageAction = async (input: MessageCreateRequest) =>
    runHubAction({
        input,
        inputSchema: messageCreateRequestSchema,
        request: (body) => ({ method: 'POST', path: '/api/blog/messages', body }),
        responseSchema: messageCreateApiSchema,
        invalidate: createMessageTags,
    })

export const deleteMessageAction = async (messageId: string) =>
    runHubAction({
        input: { messageId },
        inputSchema: messageTargetSchema,
        request: (parsed) => ({ method: 'DELETE', path: `/api/blog/messages/${parsed.messageId}` }),
        responseSchema: messageDeleteApiSchema,
        invalidate: createMessageTags,
    })

export const adminDeleteMessageAction = async (messageId: string) =>
    runHubAction({
        input: { messageId },
        inputSchema: messageTargetSchema,
        request: (parsed) => ({ method: 'DELETE', path: `/api/blog/admin/messages/${parsed.messageId}` }),
        responseSchema: adminMessageDeleteApiSchema,
        invalidate: createMessageTags,
    })

export const adminRestoreMessageAction = async (messageId: string) =>
    runHubAction({
        input: { messageId },
        inputSchema: messageTargetSchema,
        request: (parsed) => ({ method: 'POST', path: `/api/blog/admin/messages/${parsed.messageId}/restore` }),
        responseSchema: adminMessageRestoreApiSchema,
        invalidate: createMessageTags,
    })
