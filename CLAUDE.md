@AGENTS.md

Workspace-level guidance (working agreements, full-stack checklist, docs) is in `../CLAUDE.md` when working from the parent folder.

- Verify with `npm run build && npm run lint`; state when UI behavior was not checked in a browser.
- Backend contract lives in `../resto-pos-backend`; check the endpoint/schema there before changing an `*Api.ts` file.
