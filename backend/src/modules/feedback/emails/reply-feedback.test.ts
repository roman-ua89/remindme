import { describe, expect, it } from 'vitest';

import { replyFeedbackTemplate } from './reply-feedback.js';

const LOGO = 'https://app.test/logo192.png';
const APP = 'https://app.test';

describe('replyFeedbackTemplate', () => {
    it('frames the reply in Ukrainian for a page in uk, and sends the admin text as written', () => {
        const email = replyFeedbackTemplate({
            title: 'Re: Помилка у плеєрі',
            message: 'Дякуємо, уже виправили.',
            language: 'uk',
            logoUrl: LOGO,
            appUrl: APP,
        });

        expect(email.subject).toBe('Re: Помилка у плеєрі');
        expect(email.text).toContain('Дякуємо за ваш відгук про RemindMe.');
        expect(email.text).toContain('Дякуємо, уже виправили.');
        expect(email.html).toContain('lang="uk"');
        expect(email.html).toContain('Відкрити RemindMe');
    });

    it('frames the reply in English for a page in en', () => {
        const email = replyFeedbackTemplate({
            title: 'Re: Great app',
            message: 'Thanks, we are on it.',
            language: 'en',
            logoUrl: LOGO,
            appUrl: APP,
        });

        expect(email.text).toContain('Thank you for your feedback on RemindMe.');
        expect(email.html).toContain('lang="en"');
        expect(email.html).toContain('Open RemindMe');
    });

    it('escapes the admin text in the HTML and keeps line breaks', () => {
        const email = replyFeedbackTemplate({
            title: 'Re: <b>bold</b>',
            message: '<script>alert(1)</script>\nSecond line',
            language: 'en',
            logoUrl: LOGO,
            appUrl: APP,
        });

        expect(email.html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;<br>Second line');
        expect(email.html).not.toContain('<script>alert(1)</script>');
        expect(email.html).toContain('Re: &lt;b&gt;bold&lt;/b&gt;');
    });
});
