import { z } from 'zod'

export const MAIL_PATH = '/__mail'

const LINK = /https?:\/\/\S+/g

const mailSchema = z.object({ to: z.string(), subject: z.string(), text: z.string() })
type Mail = z.infer<typeof mailSchema>

const createLink = (url: string) => {
    const address = Bun.escapeHTML(url)
    return `<p><a href="${address}">${address}</a></p>`
}

const createMailItem = ({ to, subject, text }: Mail) =>
    `<li><h2>${Bun.escapeHTML(subject)}</h2><p>${Bun.escapeHTML(to)}</p>${(text.match(LINK) ?? []).map(createLink).join('')}</li>`

export const createMailbox = () => {
    const state: { mails: Mail[] } = { mails: [] }

    const receive = async (request: Request) => {
        const mail = mailSchema.safeParse(await request.json())
        if (!mail.success) return new Response('메일의 모양이 다르다', { status: 400 })
        state.mails = [mail.data, ...state.mails]
        return new Response(null, { status: 204 })
    }

    const show = () =>
        new Response(
            `<!doctype html><html lang="ko"><meta charset="utf-8"><title>로컬 메일</title><body><h1>앱이 보낸 메일</h1><ol>${state.mails.map(createMailItem).join('')}</ol></body></html>`,
            { headers: { 'content-type': 'text/html; charset=utf-8' } },
        )

    return (request: Request) => (request.method === 'POST' ? receive(request) : show())
}
