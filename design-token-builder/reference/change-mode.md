# Change an existing token set

Skip the interview. Ask only for what is missing, in one message: the token JSON file, what to change, and whether to update Figma as well.

## 1. Write the change

Save `changes.json` with either or both parts:

```json
{
  "inputs": { "primary": "#1A41B2", "accent": "#E64980" },
  "edits": [
    { "op": "set", "path": "spacing.semantic.md", "value": "{spacing.global.space-12}" },
    { "op": "set", "path": "typography.semantic.body-lg-default.fontSize", "value": "{typography.global.font-size-18}" },
    { "op": "delete", "path": "spacing.global.space-128" }
  ]
}
```

- **`inputs`** changes an interview answer and rebuilds what follows from it. It takes the same fields as `config.json`: a colour, `font`, `base`, `weights`. Use it to add Secondary or Accent, or `null` to remove one.
- **`edits`** changes single tokens. A semantic token always points to a global token. New global steps can be added for spacing, radius, border and font size.
- Adding a weight can rename existing levels, for example `strong` to `strongest`. Tell the user before running.
- When Primary changes, Secondary and Status stay as they were. Offer new suggestions for them, and pass on any `Note` the script prints.
- For a new or changed colour, or when the user wants suggestions, first run step 2 of `reference/intake.md` with that colour, Primary and Neutral, so that a contrast warning is shown before anything is written.
- **Line heights:** a set made before 4.3.0 keeps its old body line heights (1.4, 1.45, 1.5) through every change. To upgrade, only when the user asks or agrees, add `"lineHeightRule": 2` to `inputs`: all body sizes then use 1.5 or 1.65, depending on the font. This removes unused line-height steps, so it is a major version. Tell the user before running.
- If the file has no saved answers, `inputs` needs every field of `config.json`; `edits` works as is.

## 2. Confirm removals

Before deleting a token or a colour, name what goes with it and get a clear yes. If the script says a token is still used, show that list. Add `"cascade": true` only if the user agrees to delete those too.

## 3. Run

`node scripts/tokens.js change <tokens.json> changes.json <output folder>`

It checks the result, raises the version (removed: major, added: minor, value only: patch), and writes the preview, the JSON and `changelog.md`. The new version is in the preview and JSON file names, for example `pay-app-v1.0.1-tokens.json`; `changelog.md` keeps one name and covers every version. It continues the `changelog.md` next to the old JSON; if that file is elsewhere, add `--changelog <path>`. Use a new output folder so the old JSON stays available.

## 4. Deliver

Send the new preview, the new JSON and `changelog.md`, without renaming them. Sum up the change in two or three sentences: the new version, what changed, and what the team must do if names were removed. Add the hand-off notes.

## 5. Update Figma

`node scripts/tokens.js figma <new tokens.json> <folder> --from <old tokens.json>` writes a script with only the changes. Run it as described in `SKILL.md`.

- `waitingForRemove` lists variables that are no longer in the set. Deleting them unbinds every layer that uses them and can't be undone from here. Delete only after a clear yes: set `REMOVE = true` in `1-variables.js` and run it again.
- If the file has guideline pages, run `2-pages.js` with `ONLY` set to the affected pages. It replaces only the frames it made.
- If only the JSON or only Figma was updated, say that they now differ.
