# Aurix · AI Business OS

Built by Arooj Khan for small businesses. Follow a customer request from the first message to a product recommendation, an approved sale and a scheduled follow-up. The standalone app uses Next.js, TypeScript, React and Supabase. The private ChatGPT demo has its own identity and D1 storage. Data stays separate.

![Aurix command center](overview.jpg)

## Features and engineering skills

| Workspace | What to try | Implementation |
| --- | --- | --- |
| Inbox and agents | Run a request, inspect evidence, edit a reply and rate the result | Tool calls, policy lookup, optional model review and human approval |
| Contacts and bookings | Snooze a follow-up and reserve an available slot | CRM state and scheduling, optional browser speech input |
| Store and analytics | Confirm a sale, return an item and export orders | Stock reconciliation, interactive revenue charts, historical averages and CSV |
| Knowledge | Upload LumiGlow-Guide.pdf and ask about returns | PDF.js text extraction, TF-IDF and cosine ranking with page references |
| Marketing | Draft and approve a product campaign | Templates, optional model rewrite and internal scheduling |
| Automations and integrations | Create a rule and submit a sample event | Event processing, retry queue, HMAC signatures and duplicate handling |
| Team access | Invite an existing account by user ID | Google OAuth with PKCE, email sign-in, PostgreSQL row-level security and Realtime |
| Quality | Run the tests and production build | GitHub Actions, simulated provider responses and API access checks |

## Start on Windows

Install Node.js 24 and extract the ZIP. Double-click Start-Aurix.cmd and leave the terminal open. Alternatively, in this folder run

    npm ci
    npm run dev

Open http://localhost:3000 and click **Try a live workflow**. Without provider settings the demo lives in the current page and resets on refresh. Use fictional data.

1. Run the prefilled inquiry. Maya has a $30 budget. Check the product, trace and editable reply.
2. Review order, then confirm the $26 sandbox sale. Check Contacts, stock (17 → 16) and Analytics ($32 → $58). Export a CSV.
3. In Store, restock the return. Try the Inbox policy example to see a source passage. Pause the automation and compare the next run.
4. Try voice input in a compatible browser with microphone permission, or type. Bookings stay in the workspace. Browser speech may use the browser vendor's processing service.
5. Select a product in Marketing, prepare a campaign and review the draft. Explore Knowledge with a short plain text document.

## Sign in with Google

Use this freshly extracted folder. Stop any previous Aurix process first. With the app running at http://localhost:3000 select Sign in → Continue with Google and use an account allowed by your Google project. After returning, check Settings for Cloud workspace. Change the workspace name, reload, open the workspace and confirm the change persisted. Sign out when done.

Supabase shows Google enabled. A completed Google login and token exchange still need verification on the computer running Aurix. Keep Google secrets only in the provider settings. Disable the old exposed secret in Google Cloud after replacing it.

## Sign in with an email link

With Aurix running at http://localhost:3000 choose Sign in, enter the Supabase team email and click Send sign-in link. Open the newest email in the same browser profile on that computer. Keep the terminal open. This private pilot uses the default Supabase sender. Test that a saved change survives reload. The private ChatGPT preview uses a separate database.

## Provider reference for future deployments

1. Aurix already has a Supabase project and database. Do not rerun setup.sql. For a fresh project run setup.sql and then teams.sql. Use the callback URL for that project. Owners can grant editor or viewer access to existing accounts in Settings. Each account begins with demo data. The app rejects stale writes, so reopen the workspace after a conflict.
2. The included .env contains the public project URL, browser publishable key and non-secret app settings. If deploying via Git, set the public URL, publishable key and NEXT_PUBLIC_GOOGLE_ENABLED=true on your host because .env is ignored. Never put a service role key or Google secret here.
3. In Supabase Auth set the site URL to your origin and allow the exact redirect http://localhost:3000/?signedin=1 plus the equivalent HTTPS production URL. Enable Google with a web OAuth client. Register https://ejtqqxfbhsrdvlkcuhew.supabase.co/auth/v1/callback in Google Cloud. Save the Google client ID and secret in Supabase. Add test users if the Google app is in testing.
4. Enable Email, allow signups for new users and paste the HTML source from email-code.html into the Magic Link email template and save it. Configure a verified SMTP sender for real recipients. Set provider rate limits and enable abuse controls before wider access.
5. Only after the matching provider setup succeeds, set NEXT_PUBLIC_EMAIL_MODE=code and/or NEXT_PUBLIC_GOOGLE_ENABLED=true in .env.local. Restart the server or rebuild after changes. Use Sign in, then Continue with Google or Send email code. Test a valid and an invalid code, reload after a saved change, then sign out. Verify isolation with another account. Provider credentials and inbox delivery are outside the included tests.

[Google integration](https://supabase.com/docs/guides/auth/social-login/auth-google) · [Email OTP](https://supabase.com/docs/guides/auth/auth-email-passwordless) · [Redirects](https://supabase.com/docs/guides/auth/redirect-urls)

## Optional model

To enable AI rewrite set server-only OPENAI_API_KEY and AI_ALLOWED_USERS (comma-separated Supabase user UUIDs without spaces). Restart. Manual rewrites transmit draft context to OpenAI and may incur charges. Set a spend cap and server-side rate limits before wider access. No model is needed for the local rule-based matching, keyword search or draft templates.

## Checks and scope

Run npm test, npm run build and then node auth-check.mjs to verify anonymous API access is denied. The included GitHub Actions workflow runs those checks on pushes and pull requests. Deploy to a Next.js server with environment variables configured at build and runtime.

The standalone app simulates stock and revenue. It does not charge cards, place calls, deliver campaigns or sync external calendars. Campaign reminders are internal. Sample analytics are illustrative. Use fictional data. PDF search requires selectable text and supports up to 12 MB, 100 pages and 150,000 characters. Scans need OCR first.

The 58 automated tests cover application logic. Run node --env-file=.env google-check.mjs to check OAuth initiation and node --experimental-strip-types webhook-check.mjs for a simulated webhook round trip. Real account sign-in, email delivery, concurrent team sessions, microphone access and live model inference need separate verification.

## Optional retry worker

On a trusted Node.js 24 server set SUPABASE_SECRET_KEY and AURIX_WORKER_OWNERS (comma-separated owner UUIDs) in the private server environment. Leave them empty to disable the worker. Run the following as a supervised process to retry pending rules even when the app is closed.

    node --env-file=.env --experimental-strip-types jobs.mjs

Append --once for one pass. The worker polls every 15 seconds and checks the workspace version before saving to avoid overwriting concurrent edits. This process requires separate hosting. Keep privileged environment files out of Git and shared archives.

## Agent evidence and review

In Inbox, choose Sales + support and run the workflow. Check the catalog snapshot, return window and delivery passage. Missing info shows escalation. Expand Workflow steps to inspect tool results. Rate a run and open Analytics to see feedback. Try a custom policy by adding a plain-text document in Knowledge.

Search runs in memory using sparse TF-IDF vectors, cosine similarity, normalized terms and coverage. This is lexical retrieval. Product tools check prices and inventory. Replies are built from the selected evidence. Saved excerpts are point-in-time copies. Confirm current inventory and policies before acting. Local retrieval can miss synonyms, conflicts and nuanced conditions.

Model review is opt-in. Start-Aurix.cmd runs the standalone development app on localhost:3000. With Ollama running locally and qwen2.5:0.5b already installed, checking Model review lets that model select passage IDs on eligible runs. Change OLLAMA_MODEL to another installed local model as needed. To use OpenAI instead, clear OLLAMA_MODEL and supply the server settings described above. Never expose the development server on a public network. In production only the authenticated, allowlisted OpenAI path is available. Model review transmits the question and candidate passages. Do not use sensitive information.

The model can select sources and request review. It cannot place orders, send messages or invent free-form customer text in this workflow. The system renders the selected evidence. Incomplete requests skip the model. Connection failure or invalid output keeps the local draft and flags it. Marketing rewrites also support the local development model or configured OpenAI provider.

Run npm test for the retrieval, workflow, provider contract and error handling tests. Model tests use simulated responses. No live inference or Google account login is implied by passing these checks.

## Incoming webhooks

Integrations includes a test form that saves internal records without contacting an outside service. Each deployment can also receive signed requests for one designated cloud workspace. The endpoint is off by default.

1. For the standalone server, configure AURIX_WEBHOOK_OWNER with the intended Supabase user UUID and SUPABASE_SECRET_KEY with a server-only database secret. The latter has privileged database access. Keep it out of source control, browser code, and the sending app. The D1 edition uses its workspace owner ID and database binding instead. External senders need a server-reachable endpoint. A private preview may require interactive access.
2. Generate a dedicated AURIX_WEBHOOK_SECRET using 32 random bytes encoded as 64 hexadecimal characters. Use this text as the HMAC key in both the receiving server and the trusted sending backend. Do not use a Google client secret or the database key for signing. Restart the receiving server.
3. Sign in as the owner, enable the receiver in Integrations and use Refresh workspace to see newly accepted events. Pause the receiver before rotating keys. To disable the route entirely remove its secret and restart.
4. Import deliver from send-event.mjs in the sender backend. Pass the full HTTPS endpoint ending in /api/webhook, the signing secret and an event object. For a local sample, run node --env-file=.env send-event.mjs form-001 from the app directory. This writes a sample inquiry to the configured workspace. Use the same ID for retries.

Send a POST with application/json up to 8192 bytes. Use contact.created with id and name, or inquiry.created with id, name and message. X-Aurix-Timestamp is Unix time in seconds. X-Aurix-Signature is v1= followed by the HMAC-SHA256 hex digest of the timestamp, a period and the raw UTF-8 JSON. The accepted clock difference is five minutes. Use a fresh timestamp and signature for retries. A 201 response means accepted and 200 means duplicate. Retry 503 retry_later or unavailable with backoff. IDs must be unique across both event types. Receipt IDs remain in workspace data and count toward its size limit. Do not send sensitive data. Matching uses the contact name, so namesakes can be merged. Incoming events never send replies.

## Personal profile

After signing in, choose a display name in Welcome to Aurix. You can skip this step and use your email as a label. Select Edit above the dashboard to rename your profile. The display name lives in Supabase Auth user metadata and stays independent of store names and team roles. No database migration is needed.
