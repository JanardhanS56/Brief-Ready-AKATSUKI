# Ownership
Binding list: `ownership.json`. Enforced by the pre-commit hook and CI on PRs.
| Member | Branch prefix | Owns |
|---|---|---|
| janardhan | janardhan/ (integration/ for merges) | contracts, pipeline, shared, privacy, API, eval, CI, root config, docs |
| sameer | sameer/ | src/server/llm, src/server/questions |
| nikhil | nikhil/ | page, layout, CSS, components, lib/client, e2e, public |
| teja | teja/ | data (except others' annotations), docs/dev/{research,user-testing,demo,report}, README |
Everyone also owns own progress, handoff and annotations.
Tests sit beside the code (`x.test.ts`), so they follow the folder owner.
