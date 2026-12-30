import type { Transaction } from '@tiptap/pm/state'

/** Writes other words over a piece of a line in the looks of its first letter, a link included. */
export const replaceText = (tr: Transaction, { from, to }: { from: number; to: number }, text: string) =>
    text === '' ? tr.delete(from, to) : tr.replaceWith(from, to, tr.doc.type.schema.text(text, tr.doc.resolve(from).nodeAfter?.marks))
