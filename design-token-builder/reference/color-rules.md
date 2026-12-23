# How colours are suggested and checked

Everything here is carried out by `scripts/engine.js`. This page explains it and tells you how to check it.

## Suggestion rules

### Secondary: square harmony, 3 options

| Option | Hue |
|---|---|
| 1 | Primary + 90° |
| 2 | Primary + 180° |
| 3 | Primary − 90° |

1. Take Primary's hue in HSL and add the angle. The hue may move up to 8° to meet the conditions below.
2. Keep saturation and lightness close to Primary: saturation 45–92%, lightness 34–62%.
3. Tone down colours that glare: chroma at most 0.17 for yellow-green to green, 0.22 for the rest (OKLCH). This can shift the HSL hue slightly.
4. Keep a colour only if a white or a dark label reads on it at 4.5:1 and it differs from Primary by at least 11 (OKLab distance × 100).
5. Of what is left, take the one closest to the exact angle and to Primary's look.

If Primary is grey (saturation below 12%) it has no usable hue, so the angles start from blue (215°).

### Accent: 3 options

Same method at +30°, +150° and −150°, and at least 11 away from the Secondary options too.

### Neutral: 3 options

A grey tinted with Primary's hue (12% saturation), a pure grey, and a warm grey. A warm Primary gets a cool grey as the third option.

### Status: 3 sets of four

Status colours are worked out from Primary each time, in OKLCH, so that all four belong together.

1. **Temperature.** A cool Primary (blue, violet, green) pulls the whole set to the cool end; a warm one (red, orange, yellow) to the warm end.

   | Role | Warm hue | Cool hue |
   |---|---|---|
   | Success | 143° leaf green | 162° emerald |
   | Warning | 66° orange | 84° golden yellow |
   | Error | 31° orange red | 17° pinkish red |
   | Info | 256° blue | 235° sky blue |

2. **Vividness and lightness** follow Primary within a range for each role.
3. **Distance.** Each colour stays at least 11 away from Primary, Primary's button, Secondary and the other Status colours. It may move up to 20° in hue to do so. Error always stays between 9° and 40°.
4. **Label.** A white or a dark label must read on it at 4.5:1.

The three sets are *Tuned to Primary*, the opposite temperature (*Warm* or *Cool*), and *Soft* (less vivid and a little lighter).

If a distance of 11 is impossible, the colour with the largest distance is used and the check below prints a note.

## Contrast warning for colours the user typed

A typed Primary, Secondary, Accent or Status colour gets a warning when it is below 4.5:1 with white, or as text on the app background. The user chooses:

- **Keep it.** Buttons get a dark label or a darker shade, and text gets a darker shade, following the rules below.
- **Take the suggestion:** the closest shade of the same hue that reaches 4.5:1 in both cases.

Neutral has no warning, because its text always uses the dark end of the scale.

## Rules for the finished tokens

- **Solid fills** keep the chosen colour when a white or dark label reads on it. Otherwise they move darker step by step. Primary and Neutral go one step darker first if that allows a white label.
- **Labels** use `content.white` where it reaches 4.5:1, otherwise `content.dark`. The hand-off notes list the fills that need `content.dark`.
- **Text** starts at step 600 (700 for Success, Warning, Info) and moves darker until it reaches 4.5:1 on `background.base-primary`.

## Re-check

| When | Command | Passes when |
|---|---|---|
| One set of colours | `node scripts/tokens.js recheck config.json` | `Colour check passed` |
| After changing a rule | `node scripts/tokens.js recheck` | `0 problems` (144 Primary colours, 1,296 sets) |

`build` and `change` run the first one by themselves. The check works from the final hex values, separately from the code that picks them:

| Check | Condition |
|---|---|
| Label on a button | 4.5:1 or more with white or dark |
| Text on the background | 4.5:1 or more |
| Secondary angle, if suggested | within 15° of +90°, 180° or −90° (HSL), which allows for steps 1 and 3 above |
| Status hue, if suggested (OKLCH) | Success 118–188°, Warning 44–108°, Error 5–44°, Info 210–280° |
| Colours that look alike | a `Note` when Status is less than 10 from Primary, Secondary or another Status |

A `Note` is advice, not a failure: keep the colour and add an icon or a label. A colour the user typed is never changed and has no angle or hue check.

By hand, for a second opinion: compare the hue values in any colour picker set to HSL, and test the text and background hex values in a WCAG contrast checker.
