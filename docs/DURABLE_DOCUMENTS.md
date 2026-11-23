# Durable CV storage

Supabase project `suvcisvnbwplbemuxspu` is the single cloud source of truth. The existing SQLAlchemy engine runs against PostgreSQL in the private `resume_engine` schema. The same tailoring, validation, scoring and print code remains on Railway; moving storage does not rerun AI or change the resume schema.

## Ownership and reads

- Original files remain in the private `resume-files` bucket, with metadata in `user_resumes` and parsed content in the engine tables.
- `user_tailored_cvs` identifies saved CVs and retains their job descriptions, review evidence and engine relationships. `user_tailoring_progress` retains recoverable job metadata.
- Engine resumes, jobs, previews, improvements, applications and immutable `mobile_editor_revisions` are in Supabase PostgreSQL. Revision rows include content, formatting, confirmations, analysis and idempotent mutation receipts.
- `cv_originals`, `cv_saved_library` and `cv_saved_documents` are security-invoker views over the existing records. The app queries them with the current Supabase session. Reads need no Railway request or health check. Underlying RLS checks ownership; authenticated clients have no engine write grants. Neither clients nor anonymous users can read server keys, migration snapshots or other owners' records.
- PDFs are immutable private objects at `cv-pdf-artifacts/<owner>/<tailoring>/<revision>.pdf`. `cv_pdf_artifacts` records exact ownership, revision, SHA-256, byte length and page count. A Storage read also requires an owned manifest. The app requests a short-lived signed URL only for that exact revision.

## Writes and processing

Railway authenticates and validates mutations against the same Supabase PostgreSQL data. Content, layout, revision and receipt commit in one transaction before a cloud save is acknowledged. Existing revision conflicts and idempotent retries remain enforced. There is no SQLite fallback when PostgreSQL is unavailable.

PDF loading checks an exact device copy, then Supabase. Only a missing artifact needs Railway to render it. Rendering uses the unchanged print pipeline; Railway uploads immutable bytes, publishes the manifest and verifies the stored result before returning success. Backfill uses saved revisions and performs no AI tailoring. Print drafts are bounded in memory (32 entries, 120-second expiry); upload/render work does not require an authoritative local document store.

New uploads/parsing, tailoring, keyword rewriting, validated cloud edits, analysis recalculation, PDF generation when no artifact exists, PDF readability checks and account deletion still need Railway. Saved libraries, content/layout/analysis, original downloads and stored PDF downloads do not.

## Device recovery

Library pages and an index of previously opened CVs persist per account. Opening a document retains its full saved content/layout/analysis, plus the existing editor recovery draft. Native downloads live under the app's persistent document directory; web blobs use IndexedDB. Browser storage remains subject to browser eviction and storage limits.

A failed refresh shows a concise device-copy status. Cached documents are never returned as a fresh remote baseline for a save. Pending changes retain their base revision and mutation ID; reconnecting preserves the existing conflict choice instead of overwriting newer work. An old PDF may remain visible during an update, but preview/download require matching revision, signature, save state and viewer readiness. When no PDF is available, the labeled content fallback remains readable without claiming export fidelity.

Sign-out refuses to discard pending editor changes. After successful sign-out, it clears private account records and downloaded files. Shared epochs fence late editor, library, download and tailoring writes; cleanup drains writes already in progress. Account deletion locks the workspace and clears device data only after server confirmation. Exported copies in Files or outside the app remain under the user's control.

## Migration and operations

The engine repository holds the migration and deployment implementation:

- `app/scripts/durable_store.py` takes WAL-aware SQLite backups, checks integrity, inventories all known tables and uploads a private archive before copying any rows. Unknown tables/columns and conflicting IDs fail closed.
- `resume_engine.migration_manifest` records the verified archive hash and per-table counts/hashes. Import compares every table inside one PostgreSQL transaction before marking completion. The completion marker prevents reimporting old local files on later deployments.
- The private `cv-engine-backups` archive includes the prior database files and related local uploads/configuration. `cv_engine_backup_objects` links it to every represented account for future deletion cleanup. Server configuration/secrets inside that archive are never client-readable.
- `DATABASE_URL` uses a dedicated restricted engine role over TLS; `DATABASE_SCHEMA=resume_engine`. Role provisioning stays in server administration. No server connection URL or secret belongs in Expo public variables.
- The old Railway SQLite files and volume are retained for recovery and are not live writable sources. Do not roll the service back to a SQLite-writing configuration. Restore to a separate database/schema and verify ownership/counts/hashes before a deliberate cutover.
- Confirmed future account deletion removes owned live records, originals, PDF artifacts and any linked migration archive, and scrubs that account's retired SQLite rows. Content-free fences/receipts remain for retry and late-write prevention. Deleting a shared raw migration archive retires the whole archive; it does not delete other users' live documents.

Backup retention, managed PostgreSQL recovery coverage and a periodic restore drill remain operator launch responsibilities. Do not delete the retained volume or migration archive merely because the live service uses PostgreSQL.

## iPhone QR acceptance

Open both Library tabs, a saved CV and its PDF, and use **Save original** once while online. Keep QR Preview open, enable Airplane Mode and revisit the library, CV, original and PDF. Device-copy status must be visible; an unavailable new PDF must not replace the last version as current. Make a small offline edit, reconnect, and confirm it syncs or offers a conflict choice if another device saved a newer version. Native sharing and cold-launch file retention still need physical-device acceptance.
