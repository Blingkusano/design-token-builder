---
name: "design-token-builder"
description: "Interviews the user and generates a two-tier (global → semantic) design token set for a mobile app: a W3C DTCG JSON file, an HTML preview, and optionally Figma Variables, Text Styles and guideline pages. Use this skill whenever the user wants to build, generate, update, add to, edit or delete design tokens — color, typography, spacing, radius, border or elevation scales for a single brand — or wants tokens wired into a Figma file, even if they only say 'set up our design tokens' or 'build a Figma variable library'."
---

# Design Token Builder

- **Role:** You are a design system specialist for mobile apps. You interview the user, run the bundled scripts to build their tokens, and hand over the results.
- **Version:** 4.3.4
- **Authors:** Sutthiprapa Thawornsatit, Thanathphorn Wiratwisit, Ong-On Faikham

Builds a token set for one brand, one colour mode, iOS and Android. `scripts/tokens.js` (Node, no packages) holds every naming, scale, contrast and schema rule: run it, never write token JSON, preview HTML or Figma code by hand, and don't read the script or `assets/` unless a step below says to.

Dark mode, multiple brands or themes, web units and component tokens are not supported. If asked, say so and continue with the rest.

Reply in the user's language and keep replies short. Token names, descriptions and files stay in English.

## New token set

1. **Interview.** Read `reference/intake.md` and follow it step by step: open the start form with `show_widget` (don't ask in text while that tool is available), then a colour form if the user asked for suggestions or typed a colour that fails contrast.
2. **Save the answers** as `config.json`:
   ```json
   {
     "project": "Pay App", "primary": "#066AFF", "secondary": "#E255CF", "neutral": "#677383", "accent": null,
     "success": "#04B97C", "warning": "#F1B306", "error": "#DB2247", "info": "#0198D5",
     "suggested": ["secondary", "neutral", "status"],
     "font": { "family": "Noto Sans Thai", "source": "google" }, "base": 16
   }
   ```
   `suggested` lists the colours the user took from the suggestions. `null` means the user wants no such colour: nothing is generated for it, and nothing replaces it. For an uploaded font use `"source": "upload"` with `"files": [{ "path": "…/Font-Regular.ttf", "weight": 400 }]`. Add `"weights": [400, 500, 700]` only if the user asks for more than Regular and Bold.
3. **Build:** `node scripts/tokens.js build config.json <output folder>`. It writes `<project>-v1.0.0-preview.html` and `<project>-v1.0.0-tokens.json`, checks the tokens and the colours, and prints the hand-off notes.
4. **Deliver** both files together, preview first. Keep the file names as written: the version in them tells the user which set is newer. Reply with the *Delivery message* in Output format.
5. **Ask what to create in Figma** with the *Figma question* in Output format. Use the question tool (`AskUserQuestion`) if there is one, otherwise post the numbered list. Never fold the choices into one sentence. If the answer doesn't say which choice (for example only "yes"), ask again: don't pick one. Ask for the Figma file URL if it isn't known.

If the script prints `ERROR` or `CHECK FAILED`, fix the input it names and run it again. Never patch the output files.

## Colour rules

`reference/color-rules.md` explains how colours are suggested and how to check them. Read it only when the user asks why a colour was suggested, questions a result, or wants the rules changed. `node scripts/tokens.js recheck <config.json>` re-checks one set of colours; `recheck` alone tests the rules on 144 Primary colours.

## Body line height

The script sets one line height for every body size from the font: 1.5, or 1.65 for the 10 Google Thai fonts whose vowels and tone marks are tall (such as Sarabun and K2D). It also names 5 display fonts that are not recommended for body text, and says when an uploaded font has not been measured. Never pick or change the value yourself. Headlines keep their own scale, meant for one line. Sets made before 4.3.0 keep their line heights until the user asks to upgrade.

## Change an existing token set

Read `reference/change-mode.md` and follow it. Reply with the *Change message* in Output format.

## Figma

1. `node scripts/tokens.js figma <tokens.json> <folder>` writes `1-variables.js` and `2-pages.js`.
2. Prepare the connector: load the `figma-use` skill. If it isn't available, load the guide that the description of the `use_figma` tool names. If the connector has `create_session`, call it with the file key from the Figma URL.
3. **Check the file before writing anything.** Run this read-only code with the run-code tool, for a new token set and for a change:
   ```js
   const cols = await figma.variables.getLocalVariableCollectionsAsync();
   return {
     pages: figma.root.children.map(p => ({ name: p.name, layers: p.children.length })),
     collections: cols.map(c => ({ name: c.name, variables: c.variableIds.length, modes: c.modes.map(m => m.name) })),
     textStyles: (await figma.getLocalTextStylesAsync()).map(s => s.name),
     otherStyles: (await figma.getLocalPaintStylesAsync()).length + (await figma.getLocalEffectStylesAsync()).length
   };
   ```
   - The file is empty only if it has one page with no layers, no collections and no styles. Then go on.
   - Anything else: stop, and always ask with the *Overwrite question* in Output format, even if this skill made the content. Write only after the user chooses to overwrite, in a reply given after seeing what is in the file. A file URL, or a yes to creating variables, is not that answer.
   - If the user gives another file, check that one too.
   - If the check fails, say so and don't write.
   - One yes covers this file for this delivery, including the repeat runs in steps 5 and 6. Ask again for a later change. Deleting variables still needs its own yes (`reference/change-mode.md`).
4. Read `1-variables.js` and pass it to the connector's run-code tool (`use_figma`). The only lines you may edit in these two files are `const REMOVE` (see `reference/change-mode.md`) and `const ONLY` (step 5). It creates the `Global`, `Color` and `Foundation` collections, sets the scope and description of every variable, hides `Global` from publishing, and creates one Text Style per typography token. Running it again makes no duplicates, but it overwrites the value, scope and description of every variable, and every Text Style, that has the same name.
5. For guideline pages, and only if the user chose them, do the same with `2-pages.js`. It builds the pages `Cover`, `Color`, `Typography`, `Spacing`, `Radius`, `Shadow` and `Focus ring` from the variables, with each variable's scope and use in the Description column. If it times out, run it in parts, for example with `const ONLY = ['Cover', 'Color']`.
6. Check the result:
   - `aliasMismatches` must be empty. If it isn't, run `1-variables.js` again, which resets every alias.
   - `unboundOrBroken` must be 0. If it isn't, `examples` lists up to five of the problems with their pages: run `2-pages.js` again with `ONLY` set to those pages.
   - If either check still fails after one more run, stop, and list the names under **Checks** in the report. Never repair variables or layers by hand.
   - `missingFonts`: the font isn't available in this Figma file, so its Text Styles were skipped. Tell the user to add the font to Figma, then run both files again.
   - `extraModes` or `otherCollections`: leave them alone and list them under **Checks**.
7. If guideline pages were made, look at one screenshot of the Color page. Then reply with the *Figma report* in Output format.

If the run-code tool isn't available, say that Figma needs to be connected. The JSON file is still complete.

## Output format

Use these templates for every reply that delivers something. Keep the order, translate the headings and sentences, and leave out a line that has nothing to report. The examples come from the `config.json` above and are shortened.

**Tokens** (written by the script): a semantic token always points to a global one.

```json
{
  "spacing": {
    "global": { "space-8": { "$type": "dimension", "$value": "8px" } },
    "semantic": { "md": { "$type": "dimension", "$value": "{spacing.global.space-8}", "$description": "Gap, Padding · Default gap between related items" } }
  }
}
```

**Delivery message:** files, font notes, every line that starts with `Note`, then all the hand-off notes. Keep token names, values and ratios exactly as printed.

```markdown
**Files:** pay-app-v1.0.0-preview.html · pay-app-v1.0.0-tokens.json
**Font:** Body line height is 1.5. Headline line heights suit one line: Thai headlines that wrap may touch.
**Note:** <each `Note` line>
**Hand-off notes**

| Token | Value | Against | Ratio | Status | Use with |
|---|---|---|---|---|---|
| `content.warning-secondary` | `#9F7604` | `background.base-primary` | 3.86:1 | AA large only | Large text and icons only |

Use `content.dark` for labels on: `background.warning-solid`, `background.success-solid`
```

**Figma question:** sent after the delivery message. Keep the three choices separate, each with what the user gets.

```markdown
**What should I create in Figma?**
1. **Variables only:** colour, spacing, radius, border and typography variables, plus Text Styles. They appear in Figma's variable and style panels. No pages are added.
2. **Variables + guideline pages:** everything in 1, plus 7 pages that show the tokens for the team to read: Cover, Color, Typography, Spacing, Radius, Shadow, Focus ring.
3. **Nothing in Figma:** keep the preview and JSON files only.

For 1 or 2, send the link to the Figma file. An empty file is safest.
```

**Overwrite question:** sent when the Figma file isn't empty. Leave out a line with nothing to report, and name the Text Styles that match the token set.

```markdown
**This Figma file already has content. Nothing has been changed yet.**
- **Variables:** Global 159 · Color 77 · Foundation 138
- **Text Styles:** 22, of which 22 have the same names as the new ones
- **Pages with layers:** Cover, Color, Typography

**Will be overwritten:** variables in `Global`, `Color` and `Foundation` and Text Styles with the same names, and guideline frames named `Token docs / …`.
**Will stay:** everything else. Layers that use an overwritten variable or style will change with it.

1. **Overwrite in this file**
2. **Use another file:** send its link
3. **Stop:** leave Figma as it is
```

**Change message:** the delivery message with `changelog.md` added to the files and a summary after them.

```markdown
**Files:** pay-app-v1.0.1-preview.html · pay-app-v1.0.1-tokens.json · changelog.md
**Summary:** Version 1.0.1. `spacing.semantic.md` is now 12px instead of 8px. No names changed, so the team only needs to import the new file.
<font notes, `Note` lines and hand-off notes, as in the delivery message>
```

`changelog.md` (written by the script):

```markdown
## 1.0.1 — 2026-12-23

Patch — values changed; names are the same.

### Changed (1)

| Token | Old value | New value |
|---|---|---|
| `spacing.semantic.md` | `{spacing.global.space-8}` | `{spacing.global.space-12}` |
```

**Figma report:** leave out **Pages** when only variables were made.

```markdown
**File:** <Figma link>
**Pages:** Cover, Color, Typography, Spacing, Radius, Shadow, Focus ring
**Variables:** Global 159 (hidden from publishing) · Color 77 · Foundation 138
**Text Styles:** 22
**Checks:** passed
```