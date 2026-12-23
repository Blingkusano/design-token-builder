# Interview

Two forms at most. Never ask one question at a time, and never ask again for something already answered. Never choose a colour for the user.

## 1. Start form

**Always open the form. Do these steps in order:**

1. Find the tool named `show_widget` (Visualizer). If it is not in your tool list, search for it with your tool search before deciding it is missing.
2. If that tool asks you to load its guidance first (`read_me`), do so with the module `elicitation`.
3. Read `assets/forms/start.html` and pass the whole file to `show_widget` exactly as written. Do not shorten, rewrite or rebuild it. It is in Thai: only if the user writes in another language, translate the visible text.
4. Reply with one short line and wait. The form checks its own answers and returns them as one JSON line.

**Text version, only as a last resort:** use it when the search in step 1 finds no such tool, or the call in step 3 fails. Never choose it because it is shorter or easier. Post this to copy and fill in:

```
1. ชื่อโปรเจกต์:
2. Primary:          #
3. เลือกสี Neutral:   # / แนะนำสี
4. Secondary:        # / แนะนำสี / ไม่ใช้
5. Accent:           # / แนะนำสี / ไม่ใช้
6. Status:           แนะนำสี หรือ Success # · Warning # · Error # · Info #
7. Font:             Noto Sans Thai (ชื่อจาก Google Fonts หรือแนบไฟล์ font)
8. ขนาดตัวอักษรหลัก:  14 / 16 / 18
```

If something is missing or a hex is invalid, ask for all of it in one message. Blank font means `Noto Sans Thai`; blank size means 16.

In the answers, `suggest` means the user wants suggestions and `none` means the colour is not used. `none` becomes `null` in `config.json`.

**Font**
- Check a Google Font with `node scripts/tokens.js font "<name>"`. Say so if it has no Thai or lacks weight 400 or 700, then let the user decide.
- **Uploaded font:** if a font file is attached, use it and ignore the `font` answer, which still holds the default. Read the family name and weights from the file itself, and set `"source": "upload"`. The start form has already shown the licence warning, so don't repeat it. If the form wasn't used, show this once, in bold, and go on without waiting: **"⚠ Font ที่อัปโหลดเองอาจจะมีค่าลิขสิทธิ์ กรุณาตรวจสอบก่อนนำไปใช้งานจริง"**.
- If the check says a font is not recommended for body text, tell the user and let them decide before you build.
- No size below 10 is ever generated, so base 14 has no `body-xs`.

## 2. Colour form

Always save the start answers as `answers.json` and run:

`node scripts/tokens.js suggest answers.json <folder> th` (or `en`)

If it prints `Nothing to choose`, go on to build. Otherwise it writes `colors.html` with:
- **Contrast warnings** for each colour the user typed that is below 4.5:1, with two choices: keep it, or take the closest shade that passes. The script also prints them as `Hard to read`: tell the user in one sentence which colours failed.
- **Suggestions**, 3 for each colour, each shown beside Primary. Status options depend on the Secondary chosen.

- **Always open it as a form:** read `colors.html` and pass the whole file to `show_widget` exactly as written, as in step 3 above. The chosen colours come back as one JSON line.
- **Only if `show_widget` is missing or fails:** add the word `text` to the end of the command to print the options, post them and ask the user to pick one of each.

Merge both answers into `config.json`; the second form's colours replace the first's. If the user keeps a colour that failed, the script uses darker shades or a dark label so that buttons and text still reach 4.5:1.
