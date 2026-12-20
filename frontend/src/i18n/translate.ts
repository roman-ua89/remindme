import i18next from 'i18next';
import type { ParseKeys } from 'i18next';

/** A message from the API: `message` is the server's English, and `messageKey` names its translation when the server sends one. */
export type ApiMessage = { message: string; messageKey?: string };

/** `exists` for a key known only at runtime (a server key, or a form message): narrows it to a key the typed `t` accepts. */
const isTranslationKey = (key: string): key is ParseKeys => i18next.exists(key);

/**
 * The text of an API message in the current language: its `apiMessages` translation for a known `messageKey`,
 * otherwise the server's English.
 */
export function translateApiMessage({ message, messageKey }: ApiMessage): string {
    const key = messageKey ? `apiMessages.${messageKey}` : undefined;
    if (key && isTranslationKey(key)) return i18next.t(key);
    return message;
}

/** Form or UI text that may be a translation key (such as `common.cancel`): its translation, or the text itself. */
export function translateMessage(text: string): string {
    if (isTranslationKey(text)) return i18next.t(text);
    return text;
}
