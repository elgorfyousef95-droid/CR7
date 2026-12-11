# Supabase resources for LELO CHAT

This app reuses the existing Supabase project **HANOON**. It does not create a second project.

## Additive database object

The LELO account-recovery function uses `public.lelo_recovery_credentials`. The table stores a PBKDF2 hash of the user-selected recovery phrase and a per-account random salt (encoded together in `recovery_hash`). It is RLS-enabled and has no direct access for `anon` or `authenticated`; only the server-side service role can read or write it.

The table was added without deleting or rewriting existing account, chat, or profile data.

## Existing resources reused

- `profiles`
- `profile_phone_directory`
- `conversations`
- `conversation_members`
- `messages`
- `notifications`
- `lames_stories`
- `lames_contacts`
- `lames-push` Edge Function for Web Push subscriptions and dispatch

## Authentication

The new `lelo-auth` Edge Function handles phone/password sign-in, account creation, and recovery. The existing `hanoon-username-auth` function is left untouched for other applications.
