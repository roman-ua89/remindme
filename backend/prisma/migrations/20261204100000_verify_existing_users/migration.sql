-- Sign-in now needs a verified email. Accounts created before email verification existed never got a link,
-- so they count as verified; otherwise their owners could no longer sign in.
UPDATE "users" SET "email_verified_at" = CURRENT_TIMESTAMP WHERE "email_verified_at" IS NULL;
