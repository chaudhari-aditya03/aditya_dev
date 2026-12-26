# Content guide — replacing sample content honestly

The site ships with clearly-labelled sample data so every surface is designed and
testable before real content exists. Nothing sample is ever presented as real:
sample items carry a **Sample** badge, a visible banner on detail pages, and
`noindex`. Your job in the admin dashboard is to replace them with verified facts
— or unpublish them. Never just unlabel them.

## Golden rules

1. **Labels follow truth.** `isSample` off + `needsReview` off means "owner-verified
   and published as-is." Only flip those when the content is genuinely yours/real.
2. **Absent beats invented.** Missing email, socials, résumé, institution, dates,
   screenshots, stats, or links render as honest absent states. Do not fabricate
   placeholders that look real — placeholder mockups must say so.
3. **Publish gates are real.** Projects need summary + overview (≥40 chars) +
   thumbnail; articles need ≥200 chars of body; learning ≥100; experiments ≥60
   description; opportunities ≥40 description. The admin will refuse otherwise.
4. **Renames redirect.** Changing a slug 308-redirects the old URL permanently.
   Category slug renames cascade to referencing content automatically.

## Replacing content module by module (in `/admin`)

| Module | Replace | Watch out for |
| --- | --- | --- |
| Projects | Real titles/summaries, architecture, features/challenges, real screenshots in gallery (placeholder flag OFF only for real captures), repo/live links or honest notes | Keep placeholder badge on any mockup that isn't a real screenshot |
| Articles | Real essays; cover image or none | Excerpt shows on cards/meta fallback |
| Learning | Real notes/roadmaps; roadmap steps link other resources by slug; references must be real https URLs | Steps referencing missing slugs will 404 — keep the chain honest |
| Experiments | Real write-ups; attach a demo key only when the demo truly exists (`easing-lab`, `contrast-check`) | Unknown demo keys are ignored (write-up mode) |
| Activities | Real log entries with real dates | Future-dated wonders look odd — keep dates truthful |
| Opportunities | Real collaboration formats (remove the sample flag only for genuine invitations) | Sample invitations stay labelled |
| Experience / Education | Real roles/dates; institution only when supplied | Empty institution renders nothing (by design) |
| Skills | Real stack + usage notes | Core flag feeds hero/terminal shortlists |
| Social links | Real profile URLs, one per platform | Leave URL empty until configured — hidden beats dead |
| Profile | Real bio/story/beliefs; public email, avatar, résumé only when they exist | Empty résumé shows "not uploaded yet" publicly |
| Settings | Availability label/note must match reality; latest project feeds NOW BUILDING | NOW BUILDING appears only for verified non-sample published work |
| Taxonomy | Rename/reorder categories; delete only when unused | Deletes block while content references the slug |
| Media | Upload real images (auto-WebP); alt text is required etiquette | In-use assets can't be deleted — see Used ×N badge |

## Still intentionally absent (owner inputs needed)

These were never invented and remain empty until supplied in admin or env:

- Public email address, GitHub/LinkedIn URLs (social links seed as unconfigured)
- Résumé file/URL
- M.Sc. institution name/dates (education seed keeps institution null)
- Akarvi Labs start date / approved company description (company name + URL only)
- Verified project facts, real screenshots, repository/live links
- Real stats (the stats strip stays hidden until numbers are entered)
- Headshot/photo, location, interests beyond seeded samples
- Production domain + `ALLOW_INDEXING=true` cutover (M11)

## Publishing checklist

1. Content is factually yours/real → sample flag OFF, review flag OFF.
2. Images: real captures have placeholder OFF; mockups keep it ON.
3. Links: every URL resolves; otherwise use the note fields ("Private work — …").
4. Preview the draft in admin, then Publish.
5. Visit the public page: check badges, meta description, and that nothing
   claims attendance, employment, metrics, or testimonials you can't support.
6. If it later becomes inaccurate, unpublish or archive — don't leave stale
   claims live.
