# Customising the studio

The generated HTML is self-contained: one file with inline CSS, inline JS and the question bank embedded as JSON. Two ways to change how it looks or behaves:

1. **Per course, through content:** use the `course` fields in `content-schema.md` (brand, studio name, edition line, paper header, storage key, file slug).
2. **For every future course, through the template:** edit `assets/studio-template.html`, then rebuild. Edits made directly to a generated HTML file are not carried into other courses or into later builds.

## How the template is organised

| Part | Location | Notes |
| --- | --- | --- |
| Design tokens and all CSS | first `<style>` block | Tokens in `:root`, rooms in `.theme--light` / `.theme--dark`, element defaults under `:where([data-ds-element])` |
| Static shell markup | `<body>` before the scripts | Top bar, rail, splash, mobile nav, live region |
| Theme pre-paint script | first `<script>` | Reads the saved theme from `localStorage` under `{{KEY}}` before first paint |
| Course config + question bank | second `<script>` | Between `/* @course:start */ … /* @course:end */` and `/* @bank:start */ … /* @bank:end */` |
| Application | third `<script>` (IIFE) | Routing, views, store, timers, settings, design-system tab |

The generator replaces the two marker blocks and every `{{TOKEN}}` placeholder in the shell. Keep the marker comments intact.

### Placeholders

These tokens are available in the HTML shell and the pre-paint script:

`{{CODE}}`, `{{TITLE}}`, `{{BRAND}}`, `{{STUDIO}}`, `{{BRAND_SUB}}`, `{{EDITION}}`, `{{DESC}}`, `{{PAPER_TITLE}}`, `{{PAPER_INST}}`, `{{POSTER_FOOT}}`, `{{KEY}}`, `{{SLUG}}`.

Values are HTML-escaped, so tokens belong in markup or HTML attributes, not inside JavaScript string literals. Inside the application script, read `COURSE.<field>` instead (`COURSE.studio`, `COURSE.code`, `COURSE.paperInst`, and so on).

The template currently uses `{{DESC}}`, `{{STUDIO}}`, `{{CODE}}`, `{{TITLE}}`, `{{BRAND}}`, `{{BRAND_SUB}}`, `{{POSTER_FOOT}}` and `{{KEY}}`; the other tokens are available for new markup.

### Course-aware copy in the application

Course-specific text in the application reads from `COURSE` and from derived totals:

- `COURSE.*` for names, headers, storage key and download names.
- `UNITS.length`, `TOTAL_Q`, `TOTAL_MCQ`, `TOTAL_SQ`, `TOTAL_LQ` for every count.
- `ALL_UNITS()` for unit id lists in state and handlers.
- `fullMockCfg()`, `quickExamCfg()`, `paperPresets()`, `mixDetail()` for preset mixes and labels.
- `refLabel(unit)` for optional reference labels.

When adding copy, use these helpers instead of hard-coding numbers or course names. Search the template for `Microprocessor`, `CIT-343`, `328`, `six units`, `155`, `53` or `[1, 2, 3, 4, 5, 6]` after an edit; none should remain outside the demo `COURSE` and `QUESTION_BANK` blocks.

## Adding a course field

1. Add the field and its default to the `course` object in `scripts/new-studio.mjs`.
2. If the field is needed in static markup, add a token to the `tokens` map and place `{{TOKEN}}` in the shell.
3. If it is needed in the application, read `COURSE.<field>` in the template script.
4. Rebuild with the demo content and check the output.

## Design system

The studio ships with a token-driven design system; the Settings page has a **Design system** tab that documents it live.

- **Colour roles:** `--primary`, `--accent`, `--success`, `--warn`, `--info`, `--danger`, `--neutral`, each with shade stops `100` to `600` and alpha steps `10` to `90`, derived with `color-mix` from one base hex per role.
- **Rooms:** light values live in `:root` and `.theme--light`; dark values in `[data-mode="dark"]` and `.theme--dark`. Accent presets are `[data-accent="ink|forest|ochre|plum"]`.
- **Themes:** `THEMES` and `THEME_ORDER` in the application script map friendly names (`paper`, `ink`, `chalk`, `sepia`, `sage`, `plum`) to a mode and accent. Add a theme by adding an entry to both.
- **Type and space scales:** fluid `--text-xs` to `--text-xxl`, `--h1` to `--h5`, and the nine-step `--sp-1` to `--sp-9` scale (4px grid on an 8px rhythm). The `spacing-audit` skill's script checks this file: run it after any CSS change.
- **Buttons:** colour variants `btn--primary|accent|secondary|neutral|success|warning|info|danger`, style variants `btn--outline|soft|text|pill|block`, sizes `btn--xs|s|l|xl`. Legacy classes (`btn-primary`, `btn-outline`, `btn-ghost`, `btn-sm`, `btn-lg`) are token aliases and still work.
- **Elements:** defaults for `data-ds-element="section|container|flex|stack|figure|heading|text|link|list|image|svg"`.
- **Motion:** `data-motion`, `data-motion-stagger` and `data-ambient` are driven by `initMotion()`. `prefers-reduced-motion` and the Settings toggle disarm them.

The sample text in the Design system tab (`settingsDesign()`) is deliberately course-neutral. Keep it that way.

## Changing marks or presets

- Marks live in `paperMarks()` (`mcq * 1 + sq * 3 + lq * 6`) and in the labels in `renderPaper()`, `renderCoverage()` and the teacher "How marking works" note. Change all of them together.
- Presets live in `paperPresets()`, `renderExamBuilder()` and `fullMockCfg()` / `quickExamCfg()`. Labels come from `mixDetail()` and `paperMarks()`.

## Out of scope

Adding a new question type (for example fill-in-the-blank) means touching `UNITS`, `QINDEX`, `questionCard()`, marking, review filters, paper sheet sections, the printed answer key and the coverage charts. Prefer mapping new content onto MCQ, short or long answers.

## Verification checklist

After a template or generator change, rebuild the demo and check:

1. `node scripts/new-studio.mjs assets/demo-content.json <out>.html` prints `OK` and no warnings.
2. Output contains no `{{…}}` placeholders, no em dashes, and none of the old microprocessor strings.
3. Node syntax check on each inline script (`node --check` on extracted scripts).
4. Browser smoke test with Playwright at 1440×900 and 390×844:
   - splash, welcome step 1 and step 2 for all three roles;
   - student dashboard, study, exam builder, full mock start, insights;
   - candidate dashboard, full mock button, insights;
   - teacher dashboard, ready-made paper from the dashboard, paper builder, full paper preview, printable file download, coverage;
   - every settings tab including Design system (42 swatches with valid hex);
   - no console errors, no horizontal overflow on any view.
5. `node <spacing-audit>/scripts/audit-spacing.mjs <out>.html` reports 0 off-scale values.
6. Count em dashes in the output: 0.
