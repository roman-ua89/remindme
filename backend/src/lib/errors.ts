import type { FieldError } from '@remindme/contracts/common/errors';
import { MessageKey, messages, type MessageKeyValue } from '@remindme/contracts/messages';

export class AppError extends Error {
    constructor(
        message: string,
        public readonly statusCode: number,
        public readonly code?: string,
        public readonly errors?: FieldError[],
        public readonly messageKey?: MessageKeyValue,
    ) {
        super(message);
        this.name = 'AppError';
    }
}

export function keyedError(messageKey: MessageKeyValue, statusCode: number, code?: string, errors?: FieldError[]) {
    return new AppError(messages[messageKey], statusCode, code, errors, messageKey);
}

export function badRequest(message: string, errors?: FieldError[]) {
    return new AppError(message, 400, 'BAD_REQUEST', errors);
}

export function badRequestKey(messageKey: MessageKeyValue, errors?: FieldError[]) {
    return keyedError(messageKey, 400, 'BAD_REQUEST', errors);
}

export function unauthorized(messageKey: MessageKeyValue = MessageKey.AUTH_UNAUTHORIZED) {
    return keyedError(messageKey, 401, 'UNAUTHORIZED');
}

export function forbidden(message = 'Forbidden') {
    return new AppError(message, 403, 'FORBIDDEN');
}

export function notFound(message = 'Not found') {
    return new AppError(message, 404, 'NOT_FOUND');
}

export function conflict(messageOrKey: string | MessageKeyValue) {
    if (messageOrKey in messages) {
        return keyedError(messageOrKey as MessageKeyValue, 409, 'CONFLICT');
    }
    return new AppError(messageOrKey, 409, 'CONFLICT');
}

export function tooManyRequests(messageKey: MessageKeyValue = MessageKey.AUTH_TOO_MANY_ATTEMPTS) {
    return keyedError(messageKey, 429, 'TOO_MANY_REQUESTS');
}

export function validationError(errors: FieldError[]) {
    return new AppError('Validation failed', 422, 'VALIDATION_ERROR', errors);
}

/** A field error whose English `message` is the text of `messageKey`: the frontend shows its own translation of the key. */
export function keyedFieldError(field: string, messageKey: MessageKeyValue): FieldError {
    return { field, message: messages[messageKey], messageKey };
}
