# AI Resume Tailoring

An Expo iOS, Android, and web app with Home, Tailor, and Library bottom tabs. Home links directly to Tailor CV, My CVs, and Tailored CVs. It uploads PDF/DOCX originals to the existing Resume-Matcher backend and lists the signed-in user's saved CVs. Files are limited to 4 MiB. Processing failures stay visible alongside the saved original, with an explicit Retry processing action that reuses the retained file.

## Existing services

- Supabase Auth: https://suvcisvnbwplbemuxspu.supabase.co
- Railway: https://resume-matcher-production-0ffd.up.railway.app
- Upload: `POST /api/v1/mobile/resumes/upload`, multipart field `file`
- Independent libraries/content: owner-filtered Supabase `cv_originals`, `cv_saved_library` and `cv_saved_documents` views under RLS
- Delete: `DELETE /api/v1/mobile/resumes/{id}`, HTTP 204 on success
- Background tailoring: `POST /api/v1/mobile/tailor/jobs` (HTTP 202), JSON `resume_id`, `job_description`, and secure UUIDv4 `progress_id`; no length or intensity preferences
- Supabase owns durable original files, engine documents, revisions, layouts, analysis, job data and private revision-pinned PDFs. The signed-in Supabase client reads them directly. Railway validates mutations and runs processing/rendering against the same PostgreSQL store; it no longer writes an authoritative mobile SQLite copy. Server credentials stay on Railway. See [durable storage](docs/DURABLE_DOCUMENTS.md).

## Configuration

For local development, copy `.env.example` to the ignored `.env` file and fill in the existing Supabase **publishable** key from Draftbit. The example already uses the existing service URLs. Restart Expo after changing these values; no server credentials belong in this file.

Draftbit environment variables (development, staging, and production):

- `EXPO_PUBLIC_SUPABASE_URL`
- `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: client-safe `sb_publishable_...` key
- `EXPO_PUBLIC_RESUME_API_URL`

Server-only Supabase secrets belong on Railway, never in the mobile app.

## Local development with Expo Go

Use Node.js 26 and the bundled Yarn 4.19.0 from PowerShell in this repository. Yarn uses the `node-modules` linker; keep the existing lockfile and patches.

```powershell
node .yarn/releases/yarn-4.19.0.cjs install --immutable
node .yarn/releases/yarn-4.19.0.cjs start:go --clear
```

The app targets Expo SDK 58. On a physical iPhone, use Expo Go that supports SDK 58. Connect the computer and phone to the same Wi-Fi, allow Node.js through Windows Firewall on private networks, scan the terminal QR code with the iPhone Camera, and open it in Expo Go. Allow local-network access if iOS prompts. Save a screen file in VS Code to see Fast Refresh; shake the phone to open the development menu and enable Fast Refresh if needed. Keep the server running. `Ctrl+C` stops it. If LAN connectivity is unavailable, use `node .yarn/releases/yarn-4.19.0.cjs start:go --tunnel`.

If a VPN or virtual adapter supplies the QR address, set `$env:REACT_NATIVE_PACKAGER_HOSTNAME` to the computer's current Wi-Fi IPv4 address before starting Expo. This override belongs to that PowerShell session; update it when networks change. Cache clearing can take several minutes on Windows; omit `--clear` for ordinary development.

Use an existing account with email/password to test Home, all four tabs, PDF/DOCX upload, tailoring/recovery, saved CV editing, Job Match, PDF preview and sharing. Check light/dark appearance, the iOS keyboard, background/foreground recovery, and an edit followed by reopening the same CV. Expo Go does not register this app's custom native URL schemes, so production email-confirmation and password-recovery callbacks still require a development/standalone build with the already documented redirect configuration.

Local verification commands:

```powershell
node .yarn/releases/yarn-4.19.0.cjs doctor
node .yarn/releases/yarn-4.19.0.cjs expo install --check --yarn
node .yarn/releases/yarn-4.19.0.cjs typecheck
node .yarn/releases/yarn-4.19.0.cjs lint
node .yarn/releases/yarn-4.19.0.cjs test
node .yarn/releases/yarn-4.19.0.cjs bundle:web
node .yarn/releases/yarn-4.19.0.cjs bundle:ios
```

The bundle commands export locally into ignored `dist/` subdirectories. An iOS JavaScript/Hermes bundle check on Windows is not an Xcode build or a test on a physical iPhone. Follow the [official incremental upgrade guide](https://docs.expo.dev/workflow/upgrading-expo-sdk-walkthrough/) for future SDK changes.

## Authentication and uploads

Signed-out users first see the reference-based welcome screen at `/auth`. Continue with email opens the existing sign-in, create-account and password-recovery form. Restored sessions open Home directly; signing out returns to the welcome screen. Confirmation/recovery links and Terms/Privacy remain accessible while signed out. Welcome artwork and provider marks are extracted from `design/Screen-Auth-ref.jpg` into `assets/auth/`; auth colors and Inter typography are centralized in `theming/`.

Apple and Google buttons check Supabase's enabled providers before opening browser-based PKCE sign-in. Both providers are currently disabled in the existing project, so they explain how to continue with email. To enable them, configure the corresponding provider credentials in Supabase and allowlist `resume-tailoring://auth/callback` and each exact browser origin's `/auth/callback` URL. Native sign-in requires a development/standalone build with the registered scheme. Provider credentials stay in Supabase; the app uses only its existing publishable key. This is independent of the isolated email confirmation and recovery clients.

Signed-in users can open the My Account tab to see their login email, change their password with current-password verification, and sign out of this device. Signed-out screens use the shared form for sign-in, sign-up, confirmation resend and Forgot password. Supabase requires email confirmation for new accounts. Email links return to the app or browser that requested them. A password reset opens a temporary session used only to change the password, then prompts for sign-in. Signed-in sessions persist between launches, and the app checks them again when it comes to the foreground. Sign-out clears private libraries, document drafts and downloaded file caches; it refuses to discard pending editor changes. Sync or resolve those changes before signing out.

In the existing Supabase project, add these exact entries under **Authentication → URL Configuration → Redirect URLs** for native builds.

- `resume-tailoring://auth/confirm-email`
- `resume-tailoring://auth/reset-password`

For each web origin where email links should work, also add the exact HTTPS URLs ending in `/auth/confirm-email` and `/auth/reset-password`. Keep the **Confirm signup** and **Reset password** email templates pointed at `{{ .ConfirmationURL }}`, and use the latest email on the same app installation or browser profile that requested it. Configure [custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp) for delivery to customers. Keep SMTP credentials in Supabase and turn off link tracking for authentication emails. Test app-link opening in an iPhone build installed through TestFlight. [Supabase redirect settings](https://supabase.com/docs/guides/auth/redirect-urls)

In My Account, **Privacy → Manage AI permissions** shows the active Railway disclosure for the signed-in account. Before uploading or retrying parsing, starting or retrying tailoring, or applying keywords, the app checks the server’s current consent decision without sending CV data. Railway enforces the decision before every new AI dispatch. Its live `MOBILE_AI_DISCLOSURE` pins OpenRouter to `anthropic/claude-sonnet-5.5` through the Anthropic route only, with fallbacks disabled. Approval saves a hash of the complete disclosure; provider, model or disclosure changes require renewed approval. Refusal and withdrawal leave saved CV viewing, manual editing and downloading available. The notice explicitly says account-specific logging and safety-retention terms remain unverified; no zero-retention promise is made.

My Account links to internal Privacy Policy, Terms and Support screens, with optional HTTPS overrides `EXPO_PUBLIC_PRIVACY_POLICY_URL` and `EXPO_PUBLIC_TERMS_URL`. Public business details come from Railway’s `/api/v1/mobile/privacy`: `PUBLIC_OPERATOR_NAME`, `PUBLIC_OPERATOR_COUNTRY`, `PUBLIC_SUPPORT_EMAIL`, `PUBLIC_APP_RETENTION`, and `PUBLIC_LEGAL_APPROVED=true` only after approval. `EXPO_PUBLIC_SUPPORT_EMAIL` is a client-safe fallback. Missing business details remain explicitly pending and policy pages stay labeled Draft. Billing is not connected.

Delete account requires typing DELETE. The app persists a private retry receipt before starting, replaces the workspace during deletion, and clears the retiring account’s recovery drafts and private PDF cache after server confirmation. Railway fences new requests and late writes, stops owned processing, removes live originals, CVs, revisions, jobs and Supabase Auth, and accepts receipt-based completion retries after Auth is gone. A separate server worker resumes confirmed deletions after outages or device loss. Supabase retains content-free deletion fences. Cleanup includes migrated revisions, PDF objects/manifests, account-linked migration archives and retired SQLite copies; other-device copies clear on sign-out/deletion on that device. Backup retention and operator recovery procedures remain release responsibilities. Deletion does not cancel Apple subscriptions or erase exported Files. The Supabase migration is recorded in the backend repository.

The Railway `CORS_ADDITIONAL_ORIGINS` list adds exact browser preview origins without replacing existing `CORS_ORIGINS`; `http://localhost:58832` is allowed for the preview capture tool. Native iPhone requests do not use browser CORS.

Native iOS uses the system Files picker and uploads the selected URI with its original filename and canonical MIME type. Web uses the browser picker and File object. Railway processes uploads synchronously, so the app distinguishes sending the file from waiting for processing. It reloads the list even after an error because an original may already have been saved.

Each My CVs card has a three-dot menu with Save original and Delete CV. Save original opens the private Supabase file and retains an account-scoped device copy. Delete CV has a confirmation dialog. Deletion is available for every processing status. After HTTP 204, the app removes the card and refreshes the list. Errors keep the dialog open for retry; a failed refresh does not restore a confirmed deletion.

## Web access

Railway's `CORS_ORIGINS` must include the exact browser origins, preserving any port. Development: `https://2272b89538.sandbox.draftbit.dev:5101`; staging: `https://d4d5c0e323.draftbit.dev`; production: `https://4a53e9e740.draftbit.dev`. Use the current sandbox Metro port for local browser inspection. Native iOS requests do not need CORS.

## Structure

- `app/(tabs)/home.tsx`: dashboard; `app/(tabs)/tailor.tsx`: preparation form
- `app/(tabs)/library/`: My CVs and Tailored CVs with shared section navigation
- `app/index.tsx`: Home redirect; `app/my-cv.tsx`: legacy My CVs redirect
- `components/layout/` and `components/library/`: safe-area shells, headers, and section navigation
- `components/cv/`: original-CV screen, account form/sheet, real-CV selection sheet, document rows, empty states, and notices
- `lib/auth/` and `lib/supabase.ts`: authentication
- `lib/cv/`: typed responses, file validation, platform adapters, requests, and screen state
- `app/tailoring/`, `components/tailoring/`, and `lib/tailoring/`: processing, preview review, and owner-scoped workflow state
- `theming/`: light/dark colors and a shared Inter type scale in `theming/typography.ts`. Blue action fills and foreground accents use separate contrast pairs. CV/PDF styling is independent of the app theme.

## Tailoring status

Tailor CV generates real previews from Ready originals and pasted job descriptions of 50–12,000 characters. The form accepts pasted text only. Exact preparation inputs are saved separately to account-scoped device storage before submission. Only Ready originals without recovery flags can be selected. Identical inputs reopen an existing review or saved CV instead of creating another AI job. No page limits, bullet limits, or intensity preferences are sent.

`lib/tailoring/TailoringProvider.tsx` keeps the existing owner-scoped review workflow. `lib/tailoring/jobs.ts` manages durable background jobs with the same authenticated API client. Each new job gets a secure Expo Crypto UUIDv4. Its ID, exact form inputs, and start time are written to owner-scoped AsyncStorage before the short `POST /api/v1/mobile/tailor/jobs` request. The backend’s canonical progress ID is persisted on acceptance. Device storage failure prevents submission.

The processing screen preserves its document animation, elapsed-time counter, seven stages, and styling, and lets users return to Tailor while the same server job runs. Foreground jobs poll `GET /api/v1/mobile/tailor/progress/{progress_id}` every 1.75 seconds with no overlapping reads. Queued jobs continue polling. Checks come only from `completed_steps`; only a running `current_step` spins, and optional/visited-only steps remain muted. The counter uses persisted/server timestamps and never advances stages.

AppState pauses reads while backgrounded and reconciles them on foreground. Startup checks the saved job and `GET /api/v1/mobile/tailor/jobs/recent`, including recovery if the acceptance response was lost. Queued/running/succeeded/failed/interrupted states come from the backend. The Railway worker continues independently of client requests or application lifetime.

On success, `GET /api/v1/mobile/tailor/jobs/{progress_id}/result` retrieves the existing preview/review, persists the review pointer, and opens the existing Keywords Review automatically. Root navigation waits for the navigator to mount and acknowledges recovery only after the destination is reached. A delivered-job marker prevents old completed jobs from reopening. The existing review cache still stores only references, inputs, step, selections, and pending review navigation; full CV contents are not cached.

All automatic recovery uses GETs. Network interruption, restart, and lost HTTP 202 acknowledgements never trigger another AI submission. An explicit “Retry same job” resends the same idempotent progress ID when submission is unconfirmed. Explicit Retry for server-reported failed/interrupted jobs creates a fresh ID. Backgrounding/account changes/unmount cancel client transport only, and never delete the durable job reference or cancel the server worker.
Success opens the two-step Keywords → Changes review automatically. The Tailor screen links back to an unfinished review.

1. **Optimize Keywords:** displays the backend ATS estimate and score history, supported and attestation-required suggestions, applied keywords and warnings; confirmed placements appear on Changes. All returned suggestions appear in one scrollable list without batching. Users choose multiple skills before applying; “I have this” explicitly attests skills absent from the original. Every keyword request uses the latest `preview.preview_id`. The returned preview and review replace the current draft, enabling repeated applications within the backend limit of 30 keywords. Scores can rise, fall, or remain unchanged.
2. **Review Changes:** shows Skills Added and Descriptions Modified, with Skills Removed and Certifications Added only for positive counts in a two-column layout. The Summary Changes, Skills Changes, and Description Changes accordions retain dynamic counts, individual high-risk indicators, and warnings beside matching comparisons. Unmatched warnings and missing verification details remain visible in the review. The three main accordions have continuous borders. Description comparisons pair each original and updated bullet in one compact card without role/company headings. Step 1 requires applying or deselecting pending keyword selections before Continue to Changes becomes enabled; applying stays on Keywords, and failed pending selections remain retryable. Step 1 omits the placement accordion. A compact Where your keywords went section on Changes combines all current server-confirmed locations per keyword. Complete Before/After text is retained. Description originals are entirely red and struck through; updated bullets use normal text with blue only for newly added keywords confirmed by matching placement paths, with no underlines or generic diff highlights. Summary comparisons show the full original paragraph red and struck through, omit repetitive wording labels, and keep updated text plain with blue only for newly added keywords assigned to Summary. The neutral keyword-location card keeps the latest server score pair and a positive-delta badge visible, with a current-score-only fallback. Its counted, accessible disclosure starts collapsed on entry to Changes; expanded rows use foreground keyword text and stacked neutral destination badges. Added skills use compact green rows; removals and modifications retain comparisons. Backend verification data and the existing Changes safety warnings remain intact. Only the skill-attestation note uses a yellow card; engine notes use neutral text without warning icons. Actual load/apply/save failures use Notice errors; expired previews, conflicts and successful reload updates use neutral information, selected by explicit severity rather than message text. Recovery actions are retained. The Engine feedback accordion is omitted from Changes; complete suggestions, writing reports, refinement statistics and content/page-fit details remain intact in underlying preview data for future editor use. Grounding checks appear beside the related Changes content, including collapsed sections as plain-language experience and bullet locations; raw server warnings remain intact. Keyword selection never accepts experience claims automatically. The engine marks high risk diffs with `confidence: "high"`. Missing counts and comparisons remain unavailable and produce warnings; they are never inferred.
Changes ends with **Continue to CV** and “We’ll save a separate copy for you to edit.” It runs the existing latest-preview check and confirmation, serializes requests, shows Saving, and opens the acknowledged saved CV in Edit Resume. A newer server draft must be reviewed and requires another tap; failures retain Changes and its recovery action. Legacy recovery references on the removed Save step resume at Changes without saving automatically. Original CVs are never modified.

Review endpoints use the existing Supabase bearer token:

- `GET /api/v1/mobile/tailor/{tailoring_id}/review`
- `POST /api/v1/mobile/tailor/{tailoring_id}/keywords` with `expected_preview_id` and `{keyword, attested}` entries
- `POST /api/v1/mobile/tailor/{tailoring_id}/confirm` with `expected_preview_id`

409 conflicts and uncertain mutation outcomes reload the latest review without resubmitting. Validation errors preserve choices; expired previews require explicit regeneration with preserved inputs. Tailored CVs lists ready documents directly from the owner-scoped Supabase library view with pagination and reopens the same saved editor.

Run the response, diff, and authenticated-request regression tests with `node --test tests/tailoring-review.test.cjs tests/tailoring-progress.test.cjs tests/tailoring-jobs.test.cjs`. Fixtures are isolated test data and never appear in the app.

## Saved CV editor and PDF export

Confirmation and saved CVs from Library or Tailor open Edit Resume directly. Its document is the actual engine-generated PDF, loaded first from account-scoped device storage and then private Supabase Storage, using the same revision-pinned file in the inline viewer, full-screen preview and Download PDF. If no PDF is available, an explicitly labeled saved-content/device-edits view remains readable; its layout is not an export guarantee. Paper size, fonts, page breaks and section placement therefore come from Railway in every view. The compact header and resizable Content / Templates / Format trays remain. Templates lists every server option in one two-column grid; Format starts with paper, text size and margins, with detailed controls under Advanced.

Formatting pauses for 400 ms before PDF preparation; text edits retain a 700 ms pause after field completion. Text uses existing serialized autosave, while PDF refresh waits for field blur or Done. Rapid changes coalesce; stale responses are canceled/ignored. The previous PDF stays mounted beneath a compact, touch-transparent Updating preview badge centered in the PDF pane until its replacement viewer finishes loading plus two presentation frames; errors stop the spinner and retain retry. Preview stays disabled until the displayed file matches the current saved content and layout and the viewer handoff completes. WKWebView/iframe load completion is a readiness proxy, not an actual first-page-paint event. Debug-only timing logs measure format taps, debounce, writer wait, save, PDF fetch and viewer readiness, with durations only and no document data. Failures retain edits and expose retry; revision conflicts still require an explicit choice.

The coordinator reuses `saveForPdf()` to wait for refresh, flush content and commit the selected layout through the existing idempotent writer. Layout drafts remain separate from content autosaves. PDF loading first checks the exact device file and Supabase artifact manifest. Only an absent artifact requires `GET /api/v1/mobile/tailored-cvs/{id}/pdf?revision=N`, without paper overrides; Railway stores and verifies the private artifact before returning it. Existing stored PDFs remain available during a Railway outage. An owner/document/revision registry leases the identical Blob/native cached file to the full-screen viewer; Download shares that artifact. Viewer retry does not save or retrieve another PDF. Direct PDF links retain the pinned loader fallback. Done returns to the mounted editor and tools.

Content retains inline section editors, rich Experience/Project/custom-item bullets, custom sections, section actions and keyboard-aware scrolling. The compact Job Match text button sits immediately left of PDF in the editor header and opens a dedicated Job Match screen for the same resume. Back returns to the mounted editor with its selected panel and in-progress edits intact. Content keeps “Choose a section to edit” without a Job Match shortcut. Job Match retains actual engine scores, freshness and the shared save session. Job Match automatically calls the existing refreshAnalysis/ats-score workflow once per saved revision per visit when analysis is missing or stale, after content saves finish; both tabs share its result, initial calculation replaces the empty breakdown, and failures require an explicit retry. Overview centers the real score and five ordered engine metrics, with one Results out of date/Update Match area beneath the score; loading and analysis retry stay there and previous results remain visible. Missing keywords are informational chips followed directly by Recommendations; Job Match has no quick-add controls or skill mutation callback. Skills are edited manually in Edit Resume, preserving saved skills and confirmations. At most two distinct, concise recommendations omit repeated keyword advice; headline guidance links to the existing profile editor when supported. About Job Match starts collapsed and contains the explanation and tips. The short amber two-column notice appears only with a selected two-column template in Templates. Missing values remain Unavailable; zero stays empty and stale results remain labeled. Skill confirmation in tailoring stays explicit. Keyword Highlights has one scroll with the yellow/blue legend and the latest saved structured resume, without an inner switcher or job-description panel. Read-only owned saved-CV/original-CV requests load source text and tracked comparisons; whole phrases are located locally per occurrence. Existing matches use yellow, verified additions use blue, and ambiguous history stays plain. Skills chips containing a verified addition use a continuous blue container and an entirely white label; Summary and Experience retain inline word highlights. History starts loading when the account and resume are available, stays cached across tab switches, and offers Retry highlights only after a failed request. This review styling never changes saved content or PDF output. Formatting and PDF refresh never request scoring; Check PDF remains a separate readability action for the displayed revision. iOS displays PDFs with the existing WKWebView and shares through Expo Sharing; Android retains its external PDF-app fallback. Native keyboard, PDF gestures, two-page placement and sharing require iPhone validation. See `docs/TAILORING_EDIT_CONTRACT.md` and `docs/LIVE_RESUME_RENDERER.md`. Use Draftbit Publishing for native builds and deployment.

Release dependencies and required backend contracts are tracked in `docs/RELEASE_READINESS.md`. Engine feedback remains intact in underlying preview data; every verification warning remains available through review, and account-scoped review references survive relaunches while signed in.
