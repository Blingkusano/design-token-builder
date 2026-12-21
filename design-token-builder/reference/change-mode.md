# Reference: Change Mode (add / edit / delete tokens)

Load this file in full when a token set or Figma variable library from this skill already exists and the user wants to **add**, **edit**, or **delete** tokens. Change mode replaces Phases 2–5: don't rerun the interview, don't regenerate the whole token set, and read only the reference files named below.

---
## 1. Ask for what's missing (one message)

1. **Where** — which JSON file (path or attachment) and/or which Figma file (URL).
2. **What** — for each token: the action (`add` / `edit` / `delete`), the token or role, and the value (hex, px, weight …) for `add` and `edit`.

* Ask only for the fields the user hasn't given. If a field is still missing after that, ask again for that field only. Never guess a value.
* **Keep both sides in sync:** if the user names only the JSON or only the Figma file, ask once in the same message whether to apply the change to the other one too — and if yes, where it is. If they say no, record "JSON and Figma now differ" in the change summary (section 4).

## 2. Read only what the change needs

* The reference file for each affected family: `color.md` (colour), `typography.md`, or `spacing-radius-elevation-borderwidth-focusring.md` (spacing, radius, border, elevation, focus ring).
* `figma-variable-structure.md` when Figma is changed; `figma-page-structure.md` only when the Figma file already has the Foundation pages.
* Read the existing JSON (or the Figma variables) before writing, so names, aliases, and counts come from the real file.

## 3. Apply the change

**Placement** — decide the branch and collection from the family:

| Token | JSON | Figma collection |
|---|---|---|
| Colour primitive | `color.global` | `Global` (hidden from publishing) |
| Colour role | `color.semantic.[element]` | `Color` |
| Spacing / radius / border / typography / elevation | `*.global` + `*.semantic` | `Global` + `Foundation` |

If the placement is unclear (a primitive only, or a semantic alias too), ask.

**Add**
* Follow the naming convention and the family's closed set — a name the reference file doesn't allow is not added; say why and offer the nearest allowed name. What *can* be added: a Secondary or Accent palette the user had answered *None* to (its ramp plus its roles), a `spacing.global` step when the user's grid explicitly differs, a font family, or a weight level.
* Adding a weight level re-runs `typography.md`'s ladder table over the whole set, which can rename an existing level (e.g. `strong` → `strongest`) — show the renames before writing.
* Tier 1 before Tier 2: a new semantic token aliases an existing or newly added `*.global` step, never a literal.
* A new colour used as text or as a `-solid` fill gets the Round 3 contrast check (`intake-rounds.md`) before it is written.

**Edit**
* Editing a `*.global` value changes every semantic token that aliases it — list those tokens to the user and re-run the contrast check on every affected colour pair.
* A semantic token whose step is fixed in `color.md` (the `background` emphasis steps, `brand`/`brand_secondary`/`accent` content steps, `brand_secondary-solid`) is not repointed — offer to change the primitive value instead.
* Renaming a token = delete + add; Figma keeps the variable ID only when it is renamed in place, so rename in place where you can.

**Delete**
* Before deleting a `*.global` step, list the semantic tokens that alias it and ask whether to delete them too or keep the step.
* A token in a closed set the schema requires (e.g. `spacing.semantic.md`, a `base` role) breaks the locked schema — warn and ask for confirmation.
* Deleting Secondary or Accent follows `SKILL.md`'s Optional-palette rule: the whole 11-step ramp and its listed roles go.
* In Figma, deleting a variable unbinds every node that uses it — report how many nodes are bound and get an explicit yes before deleting.

## 4. Deliver only the change

* **JSON:** the updated JSON file plus a regenerated HTML preview (the preview embeds the JSON, so the two must match). Existing tokens stay untouched.
* **Figma:** only the added, edited, or deleted variables — scopes set per `figma-variable-structure.md`, every `Global` variable hidden. If the file has the Foundation pages, add, update, or remove the matching row per `figma-page-structure.md`. Run Figma changes inline, not through a subagent.
* **Change summary** — one table: **Action** · **Token** · **Old value** · **New value** · **Alias** · **Where** (JSON / Figma). Add hand-off notes (same format as `SKILL.md` Phase 1 step 3) for any colour pair that now fails WCAG AA.

## 5. Self-check before delivering

* Every changed token follows the naming convention and its family's closed set.
* Every changed or new semantic token is an alias, and every alias resolves (no alias points at a deleted step).
* Every changed colour pair passes the contrast check, or is listed in the hand-off notes.
* Nothing outside the requested change moved — token counts differ only by what was added or deleted.
* If only one side was changed, the change summary says so.

### Example — change summary

| Action | Token | Old value | New value | Alias | Where |
|---|---|---|---|---|---|
| add | `color.global.accent-50` … `accent-950` | — | 11 steps from `#E64980` | — | JSON, Figma |
| add | `color.semantic.content.accent-primary` … `-quaternary` | — | 4 tokens | `{color.global.accent-600}` … `-400` | JSON, Figma |
| edit | `color.global.primary-600` | `#1A41B2` | `#1B44BA` | used by `content.brand-primary` (8.02:1 → 7.59:1) | JSON only — JSON and Figma now differ |
