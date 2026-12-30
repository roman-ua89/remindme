/** The 200 (or 201) answer of an auth action that confirms something: the message and its key (AuthMessage). */
const authMessage = {
    description: 'The message in English, and messageKey, the key the frontend translates',
    content: { 'application/json': { schema: { $ref: '#/components/schemas/AuthMessage' } } },
};

export const openApiSpec = {
    openapi: '3.0.3',
    info: {
        title: 'RemindMe API',
        version: '1.0.0',
        description: 'REST API for the RemindMe spaced-revision application',
    },
    servers: [{ url: '/api/v1' }],
    tags: [
        { name: 'auth' },
        { name: 'health' },
        { name: 'categories' },
        { name: 'topics' },
        { name: 'entities' },
        { name: 'feedback' },
        { name: 'media' },
        { name: 'player' },
        { name: 'users' },
    ],
    paths: {
        '/health': {
            get: { tags: ['health'], summary: 'Health check: status and deployed commit (APP_COMMIT_SHA or "local")' },
        },
        '/auth/register': {
            post: {
                tags: ['auth'],
                summary:
                    'Register a new user and email a verification link after the response; no session cookie (sign in with the password once the link is opened; a mail failure does not fail registration); body may include language (uk or en; default uk), saved as settings.language; password 6–20 characters, and 422 with a password field error when it is on the common-password list (case ignored); 409 for a taken email, also when two sign-ups race; 429 after 10 per hour per IP',
                responses: { '201': authMessage },
            },
        },
        '/auth/login': {
            post: {
                tags: ['auth'],
                summary:
                    'Login and set auth cookie; password 6–20 characters (422 with a password field error otherwise), and the common-password list is not checked here; an unverified email gets the same 401 as a wrong password; 429 after 5 failed attempts per IP + email or 20 per IP in 15 minutes',
            },
        },
        '/auth/logout': {
            post: { tags: ['auth'], summary: 'Logout and clear auth cookie', responses: { '200': authMessage } },
        },
        '/auth/logout-all': {
            post: {
                tags: ['auth'],
                summary:
                    'Logout on every device: bump token_version so every issued session is rejected, and clear the auth cookie',
                responses: { '200': authMessage },
            },
        },
        '/auth/me': {
            get: {
                tags: ['auth'],
                summary:
                    'Get current user profile, with createdAt, pendingEmail (the address waiting for its confirmation link, or null) and settings (settings.language: uk or en)',
            },
            patch: {
                tags: ['auth'],
                summary:
                    'Update the display name (body: { displayName }); trimmed, max 100 characters; an empty value saves no name (null); returns the profile',
            },
            delete: {
                tags: ['auth'],
                summary:
                    'Delete the account (body: { currentPassword, confirmEmail }): 422 with a currentPassword field error for a wrong password or a confirmEmail field error when it does not match the account email; 409 for the last active admin; deletes the user with all categories, topics, cards, media assets (stored files removed after the response), daily activity, roles and tokens, then clears the auth cookie; 429 after 5 failed attempts per 15 minutes per account',
                responses: { '200': authMessage },
            },
        },
        '/auth/me/settings': {
            patch: {
                tags: ['auth'],
                summary:
                    'Update the account settings (body: any subset of { language: uk | en }, at least one key; 422 with a field error for any other value or for an empty body); a key left out keeps its value; changes no session; returns the profile with settings',
            },
        },
        '/auth/me/password': {
            post: {
                tags: ['auth'],
                summary:
                    'Change the password (body: { currentPassword, newPassword }): 401 when a parallel change (password, reset, email, logout-everywhere) already ended this session; 422 with a currentPassword field error for a wrong current password or a newPassword field error when the new one equals it or is on the common-password list (new password 6–20 characters; the list is checked case-insensitively); bumps token_version so every other session ends, re-issues the auth cookie for this browser, spends unused reset links, and emails a notice to the account address after the response; 429 after 5 failed attempts per 15 minutes per account',
                responses: { '200': authMessage },
            },
        },
        '/auth/me/email-change': {
            post: {
                tags: ['auth'],
                summary:
                    'Request an email change (body: { newEmail, currentPassword }): 422 with a currentPassword field error for a wrong password, 409 for the current or an already registered address; emails a confirmation link to the new address, and the email changes only when that link is opened; 429 after 5 requests or resends per hour per account',
                responses: { '200': authMessage },
            },
            delete: {
                tags: ['auth'],
                summary:
                    'Cancel the pending email change: its link stops working; returns { message, messageKey } even when nothing is pending',
                responses: { '200': authMessage },
            },
        },
        '/auth/me/email-change/resend': {
            post: {
                tags: ['auth'],
                summary:
                    'Send a new confirmation link to the pending address and stop the old one; 404 when no change is pending; shares the 5 per hour per account limit with the request',
                responses: { '200': authMessage },
            },
        },
        '/auth/confirm-email-change': {
            post: {
                tags: ['auth'],
                summary:
                    'Confirm an email change with the token from the link (body: { token }): switches the email, marks it verified, bumps token_version so every other session ends, and emails the old address a notice; a browser signed in as that user gets a new cookie; 400 for an unknown, used or expired link; 409 when the address was taken meanwhile; public, with an optional cookie',
                responses: { '200': authMessage },
            },
        },
        '/auth/forgot-password': {
            post: {
                tags: ['auth'],
                summary:
                    'Email a password reset link (the response never includes the token); 429 after 5 per hour per email or 10 per IP',
                responses: { '200': authMessage },
            },
        },
        '/auth/reset-password': {
            post: {
                tags: ['auth'],
                summary:
                    'Reset password with token; also verifies the email and ends every session; single use, even for two requests at once; password 6–20 characters, and 422 with a password field error when it is on the common-password list (checked before the link is used, so the link stays usable); 400 for an inactive account',
                responses: { '200': authMessage },
            },
        },
        '/auth/verify-email': {
            post: {
                tags: ['auth'],
                summary:
                    'Verify email with the token from the verification link (body: { token }); returns { message, messageKey }, no session cookie (sign in with the password next); verifies once, expires after 24 hours; any link of an already verified account returns 200 "Email already verified"',
                responses: { '200': authMessage },
            },
        },
        '/auth/resend-verification': {
            post: {
                tags: ['auth'],
                summary:
                    'Email a new verification link to an unverified account (body: { email }); same answer for every email; 429 after 5 per hour per email or 10 per IP',
                responses: { '200': authMessage },
            },
        },
        '/categories': {
            get: {
                tags: ['categories'],
                summary: 'List categories',
                description:
                    'Category DTOs carry memory: the included cards per memory state (new, learning, memorized), hidden cards left out, and entityCount counts all cards',
            },
            post: { tags: ['categories'], summary: 'Create category' },
        },
        '/categories/{categoryId}': {
            get: {
                tags: ['categories'],
                summary: 'Get category',
                description:
                    'Category DTOs carry memory: the included cards per memory state (new, learning, memorized), hidden cards left out, and entityCount counts all cards',
            },
            patch: { tags: ['categories'], summary: 'Update category' },
            delete: { tags: ['categories'], summary: 'Delete empty category' },
        },
        '/categories/{categoryId}/topics': {
            get: {
                tags: ['topics'],
                summary: 'List topics in category',
                description:
                    'Each topic carries memory: the included cards per memory state (new, learning, memorized), hidden cards left out',
            },
            post: { tags: ['topics'], summary: 'Create topic' },
        },
        '/categories/{categoryId}/topics/{topicId}': {
            get: {
                tags: ['topics'],
                summary: 'Get topic',
                description:
                    'The topic carries memory: the included cards per memory state (new, learning, memorized), hidden cards left out',
            },
            patch: { tags: ['topics'], summary: 'Update topic' },
            delete: { tags: ['topics'], summary: 'Delete topic' },
        },
        '/categories/{categoryId}/topics/{topicId}/visibility': {
            patch: {
                tags: ['topics'],
                summary:
                    'Set visibility of all cards in topic (body: { visibility: "included" | "excluded" }); returns topic',
            },
        },
        '/categories/{categoryId}/topics/{topicId}/entities': {
            get: {
                tags: ['entities'],
                summary: 'List cards in topic',
                description:
                    'Each card carries memoryState (new, learning or memorized), memoryStep (0 to 2 filled dots) and lastRevisedOn (YYYY-MM-DD, or null when never answered)',
            },
            post: {
                tags: ['entities'],
                summary: 'Create card with blocks (body also takes recallMode: boolean, default true)',
            },
        },
        '/categories/{categoryId}/topics/{topicId}/entities/{entityId}': {
            get: { tags: ['entities'], summary: 'Get card with blocks' },
            patch: { tags: ['entities'], summary: 'Update card with blocks (body may also set recallMode: boolean)' },
            delete: { tags: ['entities'], summary: 'Delete card' },
        },
        '/entities/{entityId}': {
            get: { tags: ['entities'], summary: 'Get card with blocks by card ID only' },
        },
        '/entities/first': {
            get: {
                tags: ['entities'],
                summary:
                    "Where the first card will go: target { categoryId, categoryName, topicId, topicName } for the user's earliest topic, or target null when the user has no topic yet",
            },
            post: {
                tags: ['entities'],
                summary:
                    'Create the first card (body: the card fields as in Create card, plus categoryName and topicName, 1 to 100 characters after trim). With a topic already, the card goes into the earliest one and the names are ignored; otherwise a new category and topic are created with the names, in one transaction; 201 with the card and categoryId',
            },
        },
        '/categories/{categoryId}/topics/{topicId}/entities/{entityId}/revise': {
            patch: {
                tags: ['entities'],
                summary:
                    'Mark card as revised (Player "I remember"); also increments revised_count and user_daily_activity for the X-Timezone local day. A revise gives a recalled card only when it is the first answer of that day for this card: it then sets last_revised_on, starts recalled_since if null, adds 1 to recalled_count, and sets memory_state (learning, or memorized when the series is 7 days or longer) and next_on (series day 3 or 7, or today + 30 when memorized). A second revise that day changes none of these',
            },
        },
        '/categories/{categoryId}/topics/{topicId}/entities/{entityId}/skip': {
            patch: {
                tags: ['entities'],
                summary:
                    'Mark card as skipped (Player "Not yet"); also increments skipped_count and user_daily_activity for the X-Timezone local day. Sets last_revised_on, clears recalled_since, sets memory_state to learning and next_on to the day after last_revised_on; recalled_count is never lowered',
            },
        },
        '/activity/daily': {
            get: {
                tags: ['activity'],
                summary:
                    'Daily revised/skipped counters and playerSeconds for the current user (query: month=YYYY-MM; sparse days) + firstActivityDate',
            },
        },
        '/activity/today': {
            get: {
                tags: ['activity'],
                summary:
                    "Today's counters (revisedCount, skippedCount, playerSeconds) for the X-Timezone local day; zeros if none",
            },
        },
        '/activity/score': {
            get: {
                tags: ['activity'],
                summary:
                    'Score for the current user (total drops, level, tree stage, sun gradation, drops earned today): one drop per card recalled, summed over all days; X-Timezone sets today',
                responses: {
                    '200': {
                        description: 'Score',
                        content: { 'application/json': { schema: { $ref: '#/components/schemas/Score' } } },
                    },
                },
            },
        },
        '/activity/player-time': {
            post: {
                tags: ['activity'],
                summary:
                    "Add Player time (body: { seconds: 1..300 }) to the X-Timezone local day; returns today's counters",
            },
        },
        '/stats/library': {
            get: {
                tags: ['stats'],
                summary:
                    'Library totals for the current user: categoriesCount, topicsCount, entitiesCount (all cards); includedEntitiesCount (cards with visibility "included" only); memory (the included cards per memory state: new, learning, memorized; includedEntitiesCount is their sum); firstEntityCreated is true once the user has created a card (sticky); playerOpened is true once the Player has been opened (POST /player/opened, sticky)',
            },
        },
        '/categories/{categoryId}/topics/{topicId}/entities/{entityId}/marker': {
            patch: { tags: ['entities'], summary: 'Set card marker (body: { marker: 1 | 2 | null })' },
        },
        '/categories/{categoryId}/topics/{topicId}/entities/{entityId}/visibility': {
            patch: {
                tags: ['entities'],
                summary:
                    'Set card visibility (body: { visibility: "included" | "excluded" }); does not change editedAt',
            },
        },
        '/player/batch': {
            post: {
                tags: ['player'],
                summary:
                    'Return a shuffled batch of eligible cards, picked in this order: one place for the oldest new card (when the limit is above 1), then forgotten cards, cards due by next_on, more new cards, and the rest by nearest next_on; each item has answeredToday (last_revised_on is the X-Timezone local day or later)',
            },
        },
        '/player/opened': {
            post: {
                tags: ['player'],
                summary:
                    'Mark the Player as opened for the current user (sets playerOpenedAt once; idempotent); answers 204',
            },
        },
        '/media/upload': {
            post: { tags: ['media'], summary: 'Upload image file' },
        },
        '/users': {
            get: { tags: ['users'], summary: 'List users (admin)' },
        },
        '/users/{id}': {
            get: { tags: ['users'], summary: 'Get user (admin)' },
            patch: {
                tags: ['users'],
                summary: 'Update user (admin); a change of roles bumps token_version, so the user signs in again',
            },
        },
        '/admin/overview': {
            get: {
                tags: ['admin'],
                summary:
                    'Admin Overview (users:manage): registered, active and new users, accounts not verified yet, cards total and new this week, and 30-day Daily active users and Player time series; X-Timezone sets the local day',
            },
        },
        '/feedback': {
            post: {
                tags: ['feedback'],
                summary:
                    'Send feedback, guest or signed in (body: type idea | bug | other, title min 3 and max 80, message min 5 and max 2000 (both after trim), email for guests only, language, and page, appVersion, userAgent, screenSize kept for type bug only). The signed-in account email is used and a body email is ignored. 201 with { id }; 422 for invalid fields or a guest without email; 429 after 5 messages per hour per IP',
            },
        },
        '/admin/feedback': {
            get: {
                tags: ['feedback'],
                summary:
                    'List feedback (users:manage): filters type and unread=true, newest first, 5 per page by default; counts.all and counts.unread cover the whole inbox',
            },
        },
        '/admin/feedback/{id}': {
            get: {
                tags: ['feedback'],
                summary: 'Open feedback (users:manage); marks it read',
            },
        },
        '/admin/feedback/{id}/read': {
            patch: {
                tags: ['feedback'],
                summary: 'Mark feedback read or unread (users:manage; body: { read: boolean })',
            },
        },
        '/admin/feedback/{id}/reply': {
            post: {
                tags: ['feedback'],
                summary:
                    "Reply to the sender by email (users:manage; body: title min 3 and max 80, message min 5 and max 2000, both after trim; 422 for invalid fields). The email is written in the language of the sender's page and the reply is stored on the message; 409 when the message is already answered, and the reply is not stored if the mail fails",
            },
        },
    },
    components: {
        schemas: {
            AuthMessage: {
                type: 'object',
                required: ['message', 'messageKey'],
                properties: {
                    message: { type: 'string', description: 'The message in English' },
                    messageKey: {
                        type: 'string',
                        description:
                            'Key of the message (e.g. auth.registered); the frontend shows its own translation for it',
                    },
                },
            },
            FieldError: {
                type: 'object',
                required: ['field', 'message'],
                properties: {
                    field: {
                        type: 'string',
                        description: 'The request field the error belongs to, e.g. currentPassword',
                    },
                    message: { type: 'string', description: 'The message in English' },
                    messageKey: {
                        type: 'string',
                        description:
                            'Key of the message (e.g. auth.invalid_current_password); the frontend shows its own translation for it. Absent when the error has no key (request validation)',
                    },
                },
            },
            Score: {
                type: 'object',
                required: ['totalDrops', 'level', 'treeStage', 'sunGradation', 'earnedToday'],
                properties: {
                    totalDrops: {
                        type: 'integer',
                        minimum: 0,
                        description: 'Cards recalled, summed over all days; never decreases',
                    },
                    level: {
                        type: 'integer',
                        minimum: 1,
                        maximum: 6,
                        description: 'Level 1 to 6; 0, 1, 10, 30, 70 and 150 drops open them',
                    },
                    treeStage: { type: 'integer', minimum: 1, maximum: 6, description: 'Equal to level' },
                    sunGradation: { type: 'integer', minimum: 1, maximum: 3, description: 'ceil(level / 2)' },
                    earnedToday: {
                        type: 'integer',
                        minimum: 0,
                        description: "Cards recalled on today's local day",
                    },
                },
            },
        },
    },
};
