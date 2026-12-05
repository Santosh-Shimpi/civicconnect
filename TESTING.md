# CivicConnect test checklist

## Local demo workflow
- [ ] Install dependencies and start the Next.js server.
- [ ] Open the citizen workspace.
- [ ] Submit a complaint with title, description, category, district, taluk and locality.
- [ ] Confirm a complaint reference is generated and the record appears in the complaint list.
- [ ] Open complaint details and confirm location, category and timeline.
- [ ] Switch to administrator demo in the same browser.
- [ ] Open the new complaint and change its status.
- [ ] Confirm the status and timeline update.
- [ ] Use search and status filters.
- [ ] Explore the Karnataka map and focus Raichur.
- [ ] Verify responsive layout at mobile width.
- [ ] Refresh and confirm localStorage demo records persist.

## Production acceptance tests (must pass after Supabase wiring)
- [ ] Citizen registration, email confirmation and login.
- [ ] A citizen cannot read another citizen's private profile or complaint details.
- [ ] A citizen cannot update complaint status or assign departments.
- [ ] Admin authorization is enforced server-side and by database RLS.
- [ ] Complaint number generation is collision-safe under concurrent inserts.
- [ ] Private media upload and signed read access work.
- [ ] Notifications are generated for status changes.
- [ ] Vote uniqueness is enforced by the database.
- [ ] Feedback is allowed only for the owner's resolved complaint.
- [ ] Admin audit events are recorded.
- [ ] Map and external tile/GeoJSON failures have a usable fallback.
- [ ] Production build, typecheck, lint and end-to-end tests pass.
