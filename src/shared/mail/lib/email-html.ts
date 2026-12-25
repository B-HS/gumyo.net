import { escapeMarkup } from '@shared/lib/escape-markup'

export const textToHtml = (text: string) => escapeMarkup(text).split(/\r?\n/).join('<br>')

export const renderEmailHtml = (bodyHtml: string) =>
    `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head><body style="margin:0;padding:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif">${bodyHtml}</body></html>`
