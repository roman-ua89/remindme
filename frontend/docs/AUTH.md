# Authentication — Login Flow

How sign-in and the other account flows work in RemindMe, from the browser through the Express API: sign in, create account, forgot password, reset password, email verification and logout. They all use the same cookie-based session.

Related docs: [ARCHITECTURE.md](ARCHITECTURE.md), [TECH_STACK.md](TECH_STACK.md), [backend/docs/ARCHITECTURE.md](../../backend/docs/ARCHITECTURE.md).

---

## 1. Auth model at a glance

RemindMe uses **JWT stored in an httpOnly cookie** — not localStorage or Authorization headers.

| Piece | Value / behavior |
|-------|------------------|
| Cookie name | `remindme_token` |
| Set by | `POST /api/v1/auth/login` response (`Set-Cookie`); also `POST /api/v1/auth/me/password` (the browser that changed its password) and `POST /api/v1/auth/confirm-email-change` when the browser is signed in as the user whose email changed |
| Sent by browser | Automatically on every API request (`withCredentials: true`) |
| JWT payload | `{ sub, roles, permissions, ver }`; `ver` is the user's token version |
| Sessions ended | A password reset, a password change or a confirmed email change bumps the token version, so every session issued before it stops working. A password change keeps the browser that made it signed in |
| Session lifetime | 7 days (cookie `maxAge` + JWT expiry) |
| JS access to token | **No** — `httpOnly: true` prevents XSS token theft |

```mermaid
flowchart LR
    subgraph Browser
        SPA[React SPA]
        Cookie[(httpOnly cookie<br/>remindme_token)]
    end

    subgraph Backend
        API[Express /api/v1/auth]
        JWT[JWT sign / verify]
        DB[(PostgreSQL)]
    end

    SPA -->|"POST /auth/login<br/>{ email, password }"| API
    API -->|"Set-Cookie + User JSON"| Cookie
    SPA -->|"GET /auth/me + cookie"| API
    API --> JWT
    JWT --> DB
```

---

## 2. Frontend architecture

Auth code lives in `frontend/src/features/auth/` and follows the hybrid layout from [ARCHITECTURE.md](ARCHITECTURE.md): thin routes, feature hooks, shared transport. Sign in, create account, forgot password and check your email are four views of one dialog on Home. Reset password and verify email are pages opened from links in emails.

```mermaid
flowchart TB
    subgraph UI["UI layer"]
        AuthDialog["AuthDialog<br/>(sign in, create account, forgot password, check email)"]
        EmailPages["ResetPasswordPage, VerifyEmailPage"]
        RootGuard["__root beforeLoad<br/>(route guard)"]
    end

    subgraph Hooks["Hook layer (React Query)"]
        Mutations["useLogin, useRegister, useLogout,<br/>useLogoutEverywhere, useForgotPassword, useResetPassword,<br/>useVerifyEmail, useResendVerification"]
        currentUser["currentUserQueryOptions<br/>(query, guest = null)"]
    end

    subgraph Transport["Transport layer"]
        api["features/auth/api.ts"]
        client["lib/api-client.ts<br/>(axios, withCredentials)"]
    end

    subgraph Backend["Backend"]
        routes["/api/v1/auth routes"]
    end

    AuthDialog --> Mutations
    EmailPages --> Mutations
    Notice --> Mutations
    RootGuard --> currentUser
    Mutations --> api
    currentUser --> api
    api --> client
    client --> routes
```

### Key frontend files

| File | Role |
|------|------|
| `routes/auth/login.tsx` | Legacy `/auth/login`; redirects to `/?auth=login` |
| `routes/auth/reset-password.tsx` | `/auth/reset-password?token=`; validates `token`, renders `ResetPasswordPage` |
| `routes/auth/verify-email.tsx` | `/auth/verify-email?token=`; validates `token`, renders `VerifyEmailPage` |
| `routes/index.tsx` | Public Home `/`; validates the `auth` search param (`login`, `register`, `forgot`, `check-email`) and `redirect` (the page to open after sign-in, dropped unless `getSafeRedirect` accepts it). The legacy `?login=true` maps to `auth=login` |
| `features/auth/components/AuthDialog.tsx` | Header **Log in** button and the one dialog on Home; the `auth` search param picks the view |
| `features/auth/components/LoginForm.tsx` | Sign-in view: fields, validation, links to forgot password, create account and **Send a new link** (check-email view with the typed email) |
| `features/auth/components/RegisterForm.tsx` | Create account view |
| `features/auth/components/ForgotPasswordForm.tsx` | Forgot password view; shows the server's message after sending |
| `features/auth/components/ResetPasswordPage.tsx` | New password form for the reset link |
| `features/auth/components/CheckEmailView.tsx` | Check-email view after registration: **Resend link** form, email prefilled from history state |
| `features/auth/components/VerifyEmailPage.tsx` | Sends the token once; on success the hook opens the sign-in view on Home, on failure it shows the error with **Get a new link** |
| `features/auth/schemas.ts` | Form schemas (Zod): `loginFormSchema`, `registerFormSchema`, `forgotPasswordFormSchema`, `resetPasswordFormSchema`, `resendVerificationFormSchema`, and `newPasswordFormSchema` (a copy of the contract's password rule with translation keys as messages, plus the common-password check; create account, reset and change password use it) |
| `features/auth/utils/common-password.ts` | `isCommonPassword`: loads the common-password list with a dynamic `import()` on first use, then compares the password lowercased |
| `features/auth/queries/use-login.ts` | Mutation: call API, drop the previous account's caches, cache user, open `redirect` or Home |
| `features/auth/queries/use-register.ts` | Mutation: create account (no session), open the check-email view with the address in history state. A `409` toast offers **Send a new link** |
| `features/auth/queries/use-forgot-password.ts` | Mutation: ask for a reset link |
| `features/auth/queries/use-reset-password.ts` | Mutation: set the new password; `clearSessionQueries`, open the sign-in view |
| `features/auth/utils/session-ended.ts` | `handleSessionEnded`: a `401` outside `/auth`, or from a signed-in profile or email-change request, makes a signed-in tab a guest and opens sign-in (wired in `main.tsx` through `setSessionEndedHandler` in `lib/api-client.ts`) |
| `features/auth/queries/use-verify-email.ts` | Mutation: verify the token (no session); toast, open the sign-in view (`/?auth=login`) |
| `features/auth/queries/use-resend-verification.ts` | Mutation: ask for a new verification link by email (guest) |
| `features/auth/queries/use-current-user.ts`, `current-user-query.ts` | Current-user query; a guest is cached as `null` |
| `features/auth/queries/use-logout.ts` | Mutation: set the current user to `null`, then navigate to `/` |
| `features/auth/queries/use-logout-everywhere.ts` | Mutation: end every session (`/logout-all`), then the same as logout plus a toast |
| `features/auth/queries/clear-session-queries.ts` | Shared by both logouts: cache the guest `null`, drop per-user stats and activity |
| `features/auth/api.ts` | One pure Axios function per endpoint |
| `lib/api-client.ts` | Axios instance with `withCredentials: true` |
| `lib/auth.ts` | Error helpers and `getAuthRedirect`, the guard rules (§5) |
| `routes/__root.tsx` | Global auth check on every navigation |
| `routes/_app/route.tsx` | Extra guard for protected app routes |

---

## 3. Backend architecture

Auth endpoints are mounted at `/api/v1/auth` in `backend/src/app.ts`. CORS is configured with `credentials: true` so the browser may send cookies cross-origin. In dev that only happens when `VITE_API_URL` points at the API (`localhost:5173` → `localhost:3000`); by default the Vite `/api` proxy makes the calls same-origin.

```mermaid
flowchart TB
    subgraph Express
        CORS[cors + credentials]
        CookieParser[cookie-parser]
        Validate[validate middleware<br/>loginSchema from contracts]
        AuthMW[auth middleware<br/>cookie → req.user]
    end

    subgraph AuthModule["modules/auth"]
        Routes[auth.routes.ts]
        Service[auth.service.ts]
    end

    subgraph Lib
        JWT[lib/jwt.ts<br/>signToken / verifyToken]
        Errors[lib/errors.ts]
        Prisma[lib/prisma.ts]
    end

    CORS --> CookieParser
    CookieParser --> Routes
    Routes --> Validate
    Validate --> Service
    Service --> Prisma
    Service --> JWT
    Routes --> AuthMW
    AuthMW --> JWT
    Service --> Errors
```

### Key backend files

| File | Role |
|------|------|
| `modules/auth/auth.routes.ts` | Auth endpoints (see §8): validate, call service, set cookie |
| `modules/auth/auth.service.ts` | Find user, bcrypt compare, build profile, sign JWT; create and check reset and verification tokens |
| `modules/auth/auth.rate-limits.ts` | Rate limits for login, register, forgot password and resend (429) |
| `lib/rate-limit.ts` | Limiter factory and the Postgres counter store (`rate_limit_buckets`) |
| `lib/mailer.ts` | Sends the verification and reset emails |
| `middleware/auth.ts` | Read `remindme_token` cookie, verify JWT, attach `req.user` |
| `middleware/validate.ts` | Zod validation for request body |
| `lib/jwt.ts` | `signToken`, `verifyToken`, `AUTH_COOKIE_NAME` |
| `config/session.ts` | `SESSION_MAX_AGE_MS` (7 days) |
| `packages/contracts/src/auth.ts` | Shared `loginSchema`, `User` type |
| `lib/common-passwords.ts` | `isCommonPassword`: the passwords-common list of `@zxcvbn-ts/language-common`; register, reset and change password refuse a listed password with `422` |

---

## 4. Login sequence (end-to-end)

This is the full path when a user submits the sign-in form.

```mermaid
sequenceDiagram
    actor User
    participant LoginForm
    participant useLogin
    participant apiClient as api-client
    participant Routes as auth.routes
    participant Service as auth.service
    participant DB as PostgreSQL

    User->>LoginForm: Enter email + password, click Sign in
    LoginForm->>LoginForm: Zod validation (loginFormSchema)
    LoginForm->>useLogin: mutate({ email, password })

    useLogin->>apiClient: POST /auth/login { email, password }
    Note over apiClient: withCredentials: true

    apiClient->>Routes: HTTP request
    Routes->>Routes: validate(loginSchema)
    Routes->>Service: login({ email, password })

    Service->>DB: findUnique user by email
    alt user not found or inactive
        Service-->>Routes: throw unauthorized(INVALID_CREDENTIALS)
        Routes-->>apiClient: 401 { message, messageKey }
        apiClient-->>useLogin: ApiClientError
        useLogin-->>User: Sonner toast (error message)
    else user found
        Service->>Service: bcrypt.compare(password, hash)
        alt password mismatch
            Service-->>Routes: throw unauthorized(INVALID_CREDENTIALS)
        else password valid
            Service->>DB: load roles + permissions
            Service->>Service: signToken({ sub, roles, permissions, ver })
            Service-->>Routes: { user, token }
            Routes->>Routes: res.cookie(remindme_token, token, httpOnly)
            Routes-->>apiClient: 200 User JSON + Set-Cookie
            apiClient-->>useLogin: User
            useLogin->>useLogin: queryClient.setQueryData(currentUser, user)
            useLogin->>User: navigate({ to: '/' })
        end
    end
```

### Step-by-step breakdown

#### Frontend

1. **Open the dialog** — `/` is public. The header's **Log in** button sets `?auth=login`, which opens the sign-in view of the dialog. A guest who opens a protected page is redirected to `/?auth=login&redirect=<that page>`. `/auth/login` (legacy) redirects there too, and `/?login=true` (legacy) is read as `auth=login`. The `__root` `beforeLoad` runs first and applies the rules in §5.

2. **Form validation** — `LoginForm` uses `react-hook-form` with `zodResolver(loginFormSchema)`. Invalid email or empty password show inline `FieldError` messages — no API call yet.

3. **Mutation** — On valid submit, `useLogin().mutate(values)` runs:
   - `mutationFn`: `features/auth/api.login()` → `POST /auth/login`
   - `onSuccess`: `clearSessionQueries` (drops stats and activity a previous account may have left in this tab), cache the returned `User` in React Query (`queryKeys.auth.currentUser`), then open the `redirect` page (`navigate({ href, replace: true })`) when the URL has a safe one, else `navigate({ to: '/' })`. Either drops the `auth` param and closes the dialog
   - `onError`: show a Sonner toast via `toastApiError(error)` (`lib/auth.ts`)

4. **HTTP client** — `apiClient` sends JSON with `withCredentials: true`, so the browser includes (and later stores) cookies for the API origin.

#### Backend

5. **Rate limits** — `loginIpLimiter` and `loginAccountLimiter` (`modules/auth/auth.rate-limits.ts`) run first. They count failed attempts only: 20 per IP and 5 per IP + email in 15 minutes. Past that the API answers **429** and the toast shows "Too many attempts. Please try again later." (see `docs/auth-guide.md`).

6. **Validation** — `validate({ body: loginSchema })` parses the body using the shared contract from `@remindme/contracts/auth`. Failures return `422` with field errors. The password must be 6–20 characters, so a password set under the old 8–64 rule that is longer than 20 characters is refused here; its owner signs in again after **Forgot password** sets a new one. The common-password list is not checked: sign-in only matches the stored hash.

7. **Credential check** — `authService.login()`:
   - Looks up user by normalized (lowercase) email
   - Always runs one `bcrypt.compare`: against the user's hash, or a dummy cost-12 hash when the user is missing, so an unknown email takes as long as a wrong password
   - Rejects if the user is missing, `isActive === false` or the password doesn't match
   - On failure: `unauthorized(MessageKey.AUTH_INVALID_CREDENTIALS)` → **401** (generic message — no email enumeration)

8. **Profile + token** — On success:
   - `getUserAuthProfile()` loads roles and permissions from Prisma
   - `signToken()` creates a JWT with `sub`, `roles`, `permissions`, `ver` (the user's token version)
   - Route handler sets the cookie and returns the `User` JSON (no token in the body)

9. **Cookie options** (`auth.routes.ts`):

   ```ts
   {
     httpOnly: true,
     secure: NODE_ENV === 'production',
     sameSite: 'lax',
     maxAge: SESSION_MAX_AGE_MS, // 7 days
     path: '/',
   }
   ```

---

## 4a. Other account flows

The other flows follow the same pattern as sign in: a form in the dialog or on a page, a mutation hook in `features/auth/queries/`, and an endpoint under `/api/v1/auth`. Creating an account does **not** sign in, and neither does the verification link: it only verifies, and the user then signs in with their password. A password reset ends every session. A confirmed email change ends every session too, except the browser that opened its link while signed in as that user, which gets a new cookie.

```mermaid
flowchart LR
    Create["Create account<br/>(?auth=register)"] -->|"POST /register"| Mail1["Verification email"]
    Create --> Check["Check your email<br/>(?auth=check-email)"]
    Check -->|"Resend link: POST /resend-verification"| Mail1
    Mail1 -->|"link"| VerifyPage["/auth/verify-email?token="]
    VerifyPage -->|"POST /verify-email"| Verified["Email verified,<br/>sign-in view on Home"]
    Forgot["Forgot password<br/>(?auth=forgot)"] -->|"POST /forgot-password"| Mail2["Reset email"]
    Mail2 -->|"link"| ResetPage["/auth/reset-password?token="]
    ResetPage -->|"POST /reset-password"| Ended["Every session ends<br/>user signs in again"]
    Change["Change email<br/>(Account settings)"] -->|"POST /me/email-change"| Mail3["Confirmation email<br/>to the new address"]
    Mail3 -->|"link"| ConfirmPage["/auth/confirm-email-change?token="]
    ConfirmPage -->|"POST /confirm-email-change"| Switched["Email switched, other sessions end<br/>old address notified"]
```

| Flow | Frontend | API | Result |
|------|----------|-----|--------|
| **Create account** | `RegisterForm` → `useRegister` | `POST /register` `{ email, password, displayName?, language? }` → `201` `{ message }` | No cookie: the user stays a guest. `language` is the UI language the form is shown in, so the account opens in it. The verification email is sent after the response and the dialog switches to **Check your email** (`?auth=check-email`). Signing in before opening the link answers "Invalid email or password". A taken email answers `409`; its toast has a **Send a new link** action that opens the check-email view with that email. A password on the common-password list answers `422` on `password`, before the account lookup; the form shows the same message under the field before submit |
| **Forgot password** | `ForgotPasswordForm` → `useForgotPassword` | `POST /forgot-password` `{ email }` | The server's message appears in the dialog. It comes back before the email is looked up; a reset link is emailed afterwards when the account exists |
| **Reset password** | `ResetPasswordPage` → `useResetPassword` | `POST /reset-password` `{ token, password }` | Claims the link, bumps the user's token version, so every session ends, and marks the unused reset tokens as used. `clearSessionQueries` makes the tab a guest, the message is toasted, and the sign-in view opens (`/?auth=login`). An invalid or used token, a deactivated account, or a link another request claimed first returns `400` and an error toast. A password on the common-password list answers `422` on `password` before the link is looked up, so the link stays unused |
| **Verify email** | `VerifyEmailPage` → `useVerifyEmail` | `POST /verify-email` `{ token }` → `200` `{ message }`, no cookie | Sent once when the page opens. Sets `emailVerifiedAt` and spends every unused link of the user; it starts no session, so an account already signed in on the browser stays as it is. The hook toasts "Email verified. Sign in to continue." and opens the sign-in view (`/?auth=login`). A link of an account that is already verified (opened twice, or opened by a mail scanner first) answers `200` "Email already verified. Sign in to continue." and goes the same way. An unknown link, or an expired one of an unverified account, returns `400`; the page shows the message in red with **Get a new link** and **Sign in** |
| **Resend verification** | `CheckEmailView` → `useResendVerification` | `POST /resend-verification` `{ email }` (guest) | Same answer for every email; the server's message is toasted. Only an unverified account gets a new link. The view opens after registering, from **Send a new link** under the sign-in form, from the `409` toast on **Create account**, and from **Get a new link** on a failed verify page |
| **Update profile** | `ProfileCard` → `useUpdateProfile` (on `/account`) | `PATCH /me` `{ displayName }` → `200` `User` | Saves the display name; an empty one is saved as no name. The returned user replaces the cached current user, so the header and the page update at once, and the toast says "Profile saved". **Save profile** is enabled only while the name differs from the saved one and is valid |
| **Change language** | `LanguageSwitcher` → `useLanguage` → `useUpdateUserSettings` (in `features/account`) | `PATCH /me/settings` `{ language }` → `200` `User` | Signed in only; a guest's choice stays in the browser. The page switches at once, and the returned user replaces the cached current user. A failed save switches back to the previous language and toasts the error. A `401` here ends the session like any signed-in request (`lib/api-client.ts`) |
| **Request email change** | `ChangeEmailCard` → `useRequestEmailChange` (**Change** on `/account`) | `POST /me/email-change` `{ newEmail, currentPassword }` → `200` `{ message }` | The password is checked first: a wrong one answers `422`, shown under **Current password** with no toast. The current address answers `409` `auth.email_unchanged`, a registered one `409` `auth.email_already_registered`. Otherwise a link goes to the new address and the current user is invalidated, so the pending banner appears. The email does not change yet. `429` after 5 requests or resends per hour per account |
| **Resend or cancel a pending change** | `PendingEmailChangeBanner` → `useResendEmailChange`, `useCancelEmailChange` | `POST /me/email-change/resend` → `200` `{ message }`; `DELETE /me/email-change` → `200` `{ message }` | **Resend** mails a new link to the pending address and stops the old one; `404` when nothing is pending. **Cancel** stops the link. Its success invalidates the current user, so the banner goes away |
| **Confirm email change** | `ConfirmEmailChangePage` → `useConfirmEmailChange`, at `/auth/confirm-email-change?token=` | `POST /confirm-email-change` `{ token }` → `200` `{ message }` | Called once per mount (a ref guards the effect). The hook toasts "Email address changed", refetches `/me`, and replaces the page with `/account` when the browser still has a session (the route re-issues the cookie for the same user), otherwise with `/?auth=login`. A browser signed in as another user keeps that session and also goes to `/account`. An invalid, expired or used link returns `400`, and an address taken in the meantime `409`; the page shows the message in red with **Go to account settings** and no toast |
| **Change password** | `PasswordSecurityCard` → `useChangePassword` (on `/account/security`) | `POST /me/password` `{ currentPassword, newPassword }` → `200` `{ message }` | The current password is checked first: a wrong one answers `422`, shown under **Current password** with no toast. A new password equal to the current one, or one on the common-password list, answers `422`, shown under **New password**. Otherwise the password changes and every other session ends (`token_version` + 1); unused reset links are spent. This browser gets a new cookie and stays signed in. The toast says "Password changed. Other devices were signed out." A notice goes to the account address. `429` after 5 failed attempts per 15 minutes per account |

The reset and verify pages open whether or not the user is signed in (§5).

---

## 5. After login — session and route guards

Once the cookie is set, the app treats the user as authenticated without storing the JWT in JavaScript.

```mermaid
flowchart TD
    Start([User navigates to any URL]) --> RootLoad["__root beforeLoad"]
    RootLoad --> FetchMe["fetchQuery GET /auth/me<br/>a 401 is cached as null"]
    FetchMe --> NotFoundCheck{"Matches no route?"}
    NotFoundCheck -->|Yes| ShowNotFound([Render 404 page])
    NotFoundCheck -->|No| PublicCheck{"Public page?<br/>/, /about, /feedback,<br/>/how-it-works,<br/>/auth/reset-password,<br/>/auth/verify-email,<br/>/auth/confirm-email-change"}

    PublicCheck -->|Yes| ShowPage([Render page])
    PublicCheck -->|No| AuthedCheck{Signed in?}

    AuthedCheck -->|Yes, on an auth route| RedirectHome["redirect to /"]
    AuthedCheck -->|Yes, elsewhere| ShowPage
    AuthedCheck -->|No, on an auth route| ShowPage
    AuthedCheck -->|No, elsewhere| RedirectLogin["redirect to /?auth=login<br/>&redirect=that page"]

    subgraph AppRoutes["_app beforeLoad (protected routes)"]
        AppFetch["fetchQuery GET /auth/me (cached)"]
        AppFetch --> AppAuthed{Signed in?}
        AppAuthed -->|No| AppRedirect["redirect to /?auth=login<br/>&redirect=that page"]
        AppAuthed -->|Yes| AppShow([Render app layout])
    end
```

| Guard | Location | Behavior |
|-------|----------|----------|
| Global | `routes/__root.tsx` | Fetches the current user. An address no route matches shows the 404 page to guests and signed-in users alike, with no redirect. Public pages open for everyone. Signed-in users on other `/auth/*` pages go to `/`; guests on any other page go to `/?auth=login&redirect=<that page>` |
| App shell | `routes/_app/route.tsx` | Ensures a signed-in user before any child route (`/categories`, `/player`, etc.); guests go to `/?auth=login&redirect=<that page>` |
| API | `middleware/auth.ts` | Protected backend routes read cookie, verify JWT, set `req.user` |
| Open tab | `lib/api-client.ts` → `features/auth/utils/session-ended.ts` | A `401` from any request outside `/auth`, or from a signed-in profile, email-change or password request, means the session ended elsewhere: the tab becomes a guest and the sign-in view opens with `redirect` set to the current page |

**Guests are cached as `null`.** `GET /auth/me` answers 401 to a guest. `getCurrentUser` turns that into `null`, and the current-user query caches it. Guests are therefore not refetched on every navigation, and components read "no user" without an error state. Keep it that way: an errored query with no data refetches on every hover preload, which unmounts the sign-in dialog in a loop.

**No unverified sessions.** Only login starts a session, and login refuses an unverified email, so every signed-in user is verified. The verification link only verifies: if it signed in, someone who registered another person's email could share that account with its owner, who would never learn that a stranger knows the password. There is no "please verify" notice in the app.

**Logout, log out everywhere and password reset.** Logout (`use-logout.ts`) ends only this browser's session: the cookie is cleared, but a copy of the JWT would stay valid until it expires. It sets the current-user query to `null`, so mounted components (header, Home stats) re-render as a guest without a refetch, then navigates to `/`. **Log out everywhere** (user menu, confirmed in an `AlertDialog`; `use-logout-everywhere.ts`) calls `/logout-all`, which bumps `token_version`, so every session on every device ends; this tab then does the same guest update. A password reset also ends every session and does the same guest update (`use-reset-password.ts`). All three, and login, call `clearSessionQueries`, which also drops the stats and activity caches: their keys don't include the user id, so the next account in the tab would otherwise see them.

**A session that ends elsewhere.** After **Log out everywhere**, a reset or a confirmed email change on another device, an expired cookie, or a role change by an admin, this tab still caches the user. Its next API call answers `401`. The `apiClient` interceptor reports that to `handleSessionEnded` (set in `main.tsx`), unless the request was under `/auth`, where `401` is a normal answer (`/auth/me` for a guest, a wrong password). The signed-in requests under `/auth` are the exception: `PATCH /auth/me`, `/auth/me/email-change*` and `/auth/me/password` report it too, since a `401` from them means the session ended. If the tab still has a user, it runs `clearSessionQueries`, toasts "Your session has ended. Sign in again." and opens `/?auth=login&redirect=<current page>`; signing in brings the user back there. Later `401`s of the same burst find a guest and do nothing. The interceptor also sets `sessionEnded` on the rejected `ApiClientError`, and `toastApiError`, which every mutation uses for its error toast, skips such errors, so a failed save doesn't add "Invalid or expired session" next to "Your session has ended".

**`redirect` is a same-site path only.** `getSafeRedirect` (`lib/auth.ts`) accepts a value with one leading `/` and no `//`, backslash or whitespace. Anything else is dropped, both when the search param is read and again in `useLogin`, because `navigate({ href })` with a full URL would load another site.

`GET /auth/me` uses the `auth` middleware: reads `req.cookies.remindme_token`, verifies JWT, loads fresh user profile from DB.

---

## 6. Shared contracts

Frontend and backend share types and validation via `@remindme/contracts`:

```ts
// packages/contracts/src/auth.ts
export const loginSchema = z.object({
  email: emailSchema,
  password: currentPasswordSchema, // 6–20 characters, the same messages as newPasswordSchema
})

export const userSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  displayName: z.string().nullable(),
  emailVerified: z.boolean(),
  createdAt: z.string(),
  pendingEmail: z.string().nullable(),
  settings: userSettingsSchema, // { language: 'uk' | 'en' }
  roles: z.array(z.string()),
  permissions: z.array(z.string()),
})
```

Register, reset and change password take their new password from `newPasswordSchema`: 6–20 characters (`PASSWORD_MIN_LENGTH`, `PASSWORD_MAX_LENGTH`) and at most 72 bytes in UTF-8, since bcrypt ignores anything after byte 72. Sign-in and every current-password field (change email, delete account, change password) use the same 6–20 length rule without the byte check (`currentPasswordSchema`). The contracts import only `zod`, so the common-password list is not there: the API (`lib/common-passwords.ts`) and the forms (`features/auth/utils/common-password.ts`) check it, and sign-in does not.

The same file also exports `registerSchema`, `forgotPasswordSchema`, `resetPasswordSchema` (`token`, `password`), `verifyEmailSchema` (`token`), `resendVerificationSchema` (`email`), `updateProfileSchema` (`displayName`), `updateUserSettingsSchema` (any subset of `language`, at least one key), `requestEmailChangeSchema` (`newEmail`, `currentPassword`), `changePasswordSchema` (`currentPassword`, `newPassword`), `confirmEmailChangeSchema` (`token`) and `authMessageSchema` (`{ message }`), which the password, verification and email-change endpoints answer with. `languageSchema` is `'uk' | 'en'`, and `DEFAULT_LANGUAGE` is `'uk'`: `registerSchema` takes an optional `language` and the API falls back to the default.

- **Backend** uses these schemas in the validate middleware.
- **Frontend** form schemas in `features/auth/schemas.ts` re-export the login and forgot-password schemas, and extend the register and reset ones with `confirmPassword`. Their password field is `newPasswordFormSchema`, which Account → Change password uses for its new password too: the contract's rule plus an async common-password check. The check loads the list only once a password passes the length and byte rules, through a dynamic `import()` in `features/auth/utils/common-password.ts`; if the list cannot load, the form lets the password through and the API still refuses a common one. Schemas with this check are async, so parse them with `parseAsync` or `safeParseAsync` (zod throws on a sync parse), as the schema tests do. `confirmPassword` is removed before the request, so the API payloads keep the contract shape.

---

## 7. Error handling

```mermaid
flowchart LR
    subgraph ClientErrors["Client (before API)"]
        Zod[Zod / loginFormSchema]
        Zod --> FieldError[FieldError under input]
    end

    subgraph ServerErrors["Server"]
        ServiceThrow[auth.service throws AppError]
        Handler[error-handler middleware]
        ServiceThrow --> Handler
        Handler --> JSON["{ message, messageKey, code, errors? }"]
    end

    JSON --> AxiosInt[api-client interceptor]
    AxiosInt --> ApiClientError[ApiClientError]
    ApiClientError --> Toast[Sonner toast on login failure]
```

| Scenario | Status | User-visible result |
|----------|--------|---------------------|
| Invalid email format / password outside 6–20 characters | — (client) | Red text under field |
| Common password on create account, reset or change password | — (client), then `422` | Red text under the password field: "This password is too common. Choose a different one." |
| Wrong credentials | 401 | Toast: "Invalid email or password" |
| Validation error (malformed body) | 422 | Toast with validation message |
| Expired / tampered session on `/auth/me` | 401 | Silent redirect to `/?auth=login` (route guard) |
| Session ended while the tab was open (any request outside `/auth`, or a signed-in profile, email-change or password request) | 401 | Toast "Your session has ended. Sign in again."; the sign-in view opens, and sign-in returns to the page |
| Reset or verification link invalid, used or expired | 400 | Reset: error toast. Verify page: the message in red. A verification link of an already verified account is not an error: `200` "Email already verified" |
| Too many attempts (login, create account, forgot password, resend) | 429 | Toast: "Too many attempts. Please try again later." |
| Network / server error | 5xx | Toast: generic error message |

Login intentionally uses the **same error message** for unknown email and wrong password (`AUTH_INVALID_CREDENTIALS`) to avoid leaking which emails are registered.

---

## 8. API reference

All paths are under `/api/v1/auth`. Request and response bodies are JSON. `Set-Cookie` comes back from login, logout, logout-all, change password and confirm-email-change (the last one only for a browser signed in as that user), but not from register or verify-email.

| Method | Path | Auth | Request | Response |
|--------|------|------|---------|----------|
| `POST` | `/register` | None | `{ email, password, displayName?, language? }` (`language` is `uk` or `en`; default `uk`) | `201` `{ message }`, no cookie. Sends the verification email after the response. `409` for a taken email. `422` for a password on the common-password list (field `password`) |
| `POST` | `/login` | None | `{ email, password }` | `200` + `Set-Cookie: remindme_token` + `User`. `401` for an unverified email, same as a wrong password. `422` for a password outside 6–20 characters (field `password`) |
| `GET` | `/me` | Cookie | — | `200` `User` (with `createdAt`, `pendingEmail` and `settings`), or `401` for a guest |
| `POST` | `/logout` | None | — | `200` `{ message }` + clears the cookie |
| `POST` | `/logout-all` | Cookie | — | `200` `{ message }` + clears the cookie. Ends every session on every device (`token_version` + 1) |
| `POST` | `/forgot-password` | None | `{ email }` | `200` `{ message }`. Emails a reset link when an active account exists |
| `POST` | `/reset-password` | None | `{ token, password }` | `200` `{ message }`. Ends every session and verifies the email. `400` for an invalid, used or expired token, or a deactivated account. `422` for a password on the common-password list (field `password`) |
| `POST` | `/verify-email` | None | `{ token }` | `200` `{ message }`, no cookie: "Email verified", or "Email already verified" for an account that is. `400` for an unknown token, or an expired one of an unverified account |
| `POST` | `/resend-verification` | None | `{ email }` | `200` `{ message }`, the same for every email |
| `PATCH` | `/me` | Cookie | `{ displayName }`: trimmed, max 100 characters; an empty value clears it | `200` `User`. `422` for a name over 100 characters |
| `PATCH` | `/me/settings` | Cookie | Any subset of `{ language }` (`uk` or `en`), at least one key | `200` `User` with the new `settings`. `422` for another language or an empty body. Changes no session |
| `POST` | `/me/email-change` | Cookie | `{ newEmail, currentPassword }` | `200` `{ message }`, and a link to the new address. `422` for a wrong password (field `currentPassword`). `409` for the current address or one already registered. `429` (5 per hour per account, shared with the resend) |
| `POST` | `/me/email-change/resend` | Cookie | — | `200` `{ message }`. Sends a new link to the pending address and stops the old one. `404` when nothing is pending. `429` |
| `DELETE` | `/me/email-change` | Cookie | — | `200` `{ message }`. Stops the pending link; also `200` when nothing is pending |
| `POST` | `/me/password` | Cookie | `{ currentPassword, newPassword }` | `200` `{ message }`. Ends every other session; this browser gets a new cookie and stays signed in. `401` when a parallel change (password, reset, email, logout-everywhere) already ended this session; nothing is written. `422` for a wrong current password (field `currentPassword`), or a new password equal to it, or one on the common-password list (field `newPassword`). `429` after 5 failed attempts per 15 minutes per account |
| `POST` | `/confirm-email-change` | Optional cookie | `{ token }` | `200` `{ message }`. Switches the email, marks it verified and ends every other session. A browser signed in as that user gets a new cookie. Also notifies the old address. `400` for an unknown, used or expired link. `409` when the address was taken meanwhile |

`/register`, `/login`, `/forgot-password`, `/resend-verification` and the email-change requests (`/me/email-change` and its resend, which share one budget per account) and the password change are rate-limited and answer `429` with a `Retry-After` header when a limit is hit. The limits are listed in `docs/auth-guide.md`.

**Example login request** (browser sends automatically via axios):

```http
POST /api/v1/auth/login HTTP/1.1
Host: localhost:3000
Content-Type: application/json
Origin: http://localhost:5173

{"email":"user@example.com","password":"secret"}
```

**Example success response**:

```http
HTTP/1.1 200 OK
Set-Cookie: remindme_token=eyJ...; Path=/; HttpOnly; SameSite=Lax; Max-Age=604800
Content-Type: application/json

{"id":"...","email":"user@example.com","displayName":null,"emailVerified":true,"createdAt":"2026-12-04T10:00:00.000Z","pendingEmail":null,"settings":{"language":"uk"},"roles":["user"],"permissions":[...]}
```

---

## 9. Local development checklist

1. Backend running on `http://localhost:3000` with `CORS_ORIGIN=http://localhost:5173`.
2. Frontend `VITE_API_URL` is unset by default, so the app calls the relative `/api/v1`, which the Vite dev server proxies to `http://localhost:3000` (see `lib/api-client.ts` and `vite.config.ts`).
3. Browser must allow third-party cookies only if origins differ; same-site `lax` works for typical dev setup.
4. JWT secret and expiry configured in backend `.env` (`JWT_SECRET`, `JWT_EXPIRES_IN`).
5. Reset and verification emails use `MAIL_DRIVER`. With the default `MAIL_DRIVER=console`, the whole email, including the raw token and link, is written to the backend log. Copy the link from there to open `/auth/reset-password?token=` or `/auth/verify-email?token=`. With `MAIL_DRIVER=mailpit` (after `docker compose up -d` in `backend/`), the emails land in the Mailpit inbox at `http://localhost:8025` instead.
