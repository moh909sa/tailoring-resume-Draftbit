# Product decisions

- The app uses a shared Inter type scale, neutral bordered surfaces, and restrained blue emphasis across both themes. Document typography and rendering remain independent.

- Mobile AI processing requires an explicit account-level choice tied to the current provider disclosure. Saved CVs stay available after refusal.

- Confirmation and password reset links use device-bound verification, with a temporary password reset session isolated from the signed-in CV account.

- Original CV storage and AI processing are separate: a processing failure never hides a saved original.

- Home, Tailor, and Library separate preparation from original-file management; AI tailoring stays disabled until the real workflow is connected.

- Original CV deletion requires confirmation and is handled by Railway for every processing status; the app never deletes Storage files directly.

- Tailoring uses a three-step review with explicit skill attestation and final confirmation; only the server supplies scores and changes, and original CVs remain unchanged.

- Processing displays only real Resume-Matcher stage progress; authenticated polling is independent of the authoritative preview request and never adds AI work.

- Tailoring runs as a durable Railway background job; saved IDs and GET-only recovery survive backgrounding and relaunch without automatically repeating AI work.

- Grounding checks appear alongside Changes and the final safety review with readable experience/bullet locations; keyword suggestions are never paginated by the backend application limit.

- Review Changes emphasizes primary metrics and a calm expandable verification section, with complete struck-through original summaries beside word-level highlights.

- Review Changes keeps verification warnings with their individual comparisons and shows unmatched safety issues without a separate verification accordion.

- Review Changes uses connected accordions, compact added skills, and full description comparisons; Save holds the updated CV preview and outstanding added-skill checks.

- Save uses three live metrics and a neutral expandable verification review, retaining all safety details and explicit authenticated confirmation.

- Save displays an ordered complete CV directly; inline editing remains unavailable until authenticated versioned draft updates and revision-bound confirmation are supported.

- The read-only Save CV uses a continuous professional document layout with shared section headings, subtle dividers, and grouped entries.

- Confirm & Save hands off to a durable saved-CV editor with account-scoped recovery, revision-safe autosaves, explicit skill confirmation, current job-match analysis, and actual revision-bound PDF preview/export.

Tailor preparation is saved per account; identical inputs reopen existing results, and engine feedback and verification warnings remain available through confirmation.

Editor tab and PDF state transitions retain a stable NativeWind variable-provider structure under the existing Expo Router navigator.

Resume Review uses Keywords → Changes; confirmation saves a separate copy directly from Changes before opening the editor.

Changes confirms and saves before opening PDF preview; Edit Resume returns after saving and refreshes the same document while retaining paper size.

CV Editor keeps a fixed content navigation order and evidence-based Job Match disclosures; Design & Layout reuses Preview paper sizes, while unsupported formatting and inline keyword provenance remain backend-dependent.

CV Editor uses persistent secondary navigation: Edit CV → Resume Content / Design & Layout and Job Match → Overview / Keyword Highlights, without replacing the autosave session.

Resume Content uses a continuous inline form with growing text fields and open entry cards, reusing canonical autosave while preserving editor tabs and preview-first navigation.

Resume Content restores section rows and original editors without the intro; previews, empty hints and captured scroll-offset restoration keep the list easy to resume.

Section editor fields wrap and grow from saved text before focus; Summary stays roomy and iOS keyboard-aware scrolling keeps Done in a fixed header.

- Resume Content shares engine section names/order with export, supports independent entry/custom-section copies, and limits rich-text tools to description fields the PDF renderer supports.

- Resume Content uses one trailing section menu and named whole-section deletion through the existing save flow; item removal stays inside section editors.

- Design & Layout saves full revision-bound formatting through the mobile editor API; preview, download and readability use that saved layout without paper overrides.

- Edit Resume keeps a local structured document above compact tools; formatting trials stay separate from content autosave and commit only for explicit PDF export.

- Saved CVs open directly in Edit Resume; local paginated pages, pinch/pan/Fit and a continuously resizable tools divider retain one shared document and revision-aware PDF export.

- Templates presents all engine options in one grid with local single/sidebar layouts; explicit PDF preparation waits for refresh and serializes the layout captured at the tap.

- Edit Resume uses the actual revision-pinned Railway PDF, with debounced saves after formatting or field completion and one leased artifact for inline view, preview and download.

- Inline PDF updates use leased layers and viewer-load readiness before handoff; debug-only duration logs distinguish readiness from unobservable native first-page paint.

- Job Match opens from the editor header beside PDF in a dedicated screen, sharing the saved CV session and retaining the editor panel and edits on Back.

- Job Match Overview groups real scores, template-aware ATS guidance, missing-keyword chips and recommendations in one breakdown card, followed by About JD Match and Tips; highlight guidance stays in Keyword Highlights.

- Keyword Highlights renders the saved resume in one scroll with per-occurrence yellow matches and verified blue additions, using owned original text or exact tracked comparisons and leaving ambiguous history plain.

- Job Match Overview keeps refresh/status beside the score, limits recommendations, collapses help, and places two-column ATS guidance in Templates.

- Job Match missing keywords are informational only; skill edits use Edit Resume while tailoring confirmations remain unchanged.

- Keyword Highlights retains account/document history across tabs and uses a compact legend with failure-only retry.

- Job Match automatically analyzes missing or stale saved revisions once per visit, sharing the result across tabs and preserving prior scores during refresh.

- Keyword Highlights fills entire Skills chips blue when their existing classification contains a verified added keyword, preserving inline highlights elsewhere.

Account deletion uses a persistent private completion receipt and blocks the retiring workspace; AI recipients and consent renewal are controlled by the backend disclosure.

- Use the existing engine’s PostgreSQL support with Supabase as the single durable document store; read owned documents and revision-pinned private PDFs directly, retaining account-scoped device recovery.

- Upgrade incrementally through Expo SDK 56 and 57 to 58, retaining NativeWind v4, migrating Router imports and native instance refs, and using CSS browser safe areas with local Expo Go development.

- Open the reference-based auth welcome screen before the signed-out workspace, reuse email authentication, and use guarded browser PKCE callbacks for enabled Apple/Google providers.
