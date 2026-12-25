'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { requestMailbox } from '@entities/mailbox/mailbox-request'
import { mailboxSentSchema } from '@entities/mailbox/mailbox.schema'
import type { ForwardMailParams, ReplyMailParams, SendMailParams } from '@entities/mailbox/mailbox.type'
import { QUERY_KEY } from '@shared/query/query-key'

type MailReply = { messageId: number; params: ReplyMailParams }

type MailForward = { messageId: number; params: ForwardMailParams }

const postMail = async (path: string, body: SendMailParams | ReplyMailParams | ForwardMailParams) =>
    requestMailbox(path, mailboxSentSchema, { method: 'POST', body })

const useSendMutation = <Input>(send: (input: Input) => ReturnType<typeof postMail>) => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (input: Input) => send(input),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: QUERY_KEY.MAILBOX.MESSAGES.ALL })
            queryClient.invalidateQueries({ queryKey: QUERY_KEY.MAILBOX.FOLDERS.ALL })
        },
    })
}

export const useSendMail = () => useSendMutation((params: SendMailParams) => postMail('/messages/send', params))

export const useReplyMail = () => useSendMutation(({ messageId, params }: MailReply) => postMail(`/messages/${messageId}/reply`, params))

export const useForwardMail = () => useSendMutation(({ messageId, params }: MailForward) => postMail(`/messages/${messageId}/forward`, params))
