---
name: learning-studio
description: This skill should be used when the user wants to generate a self-contained, interactive study or exam-prep web page (a "learning studio") for a course, or turn a question bank into a single HTML file with practice mode, timed exams, a printable paper builder, progress insights and a design-system settings tab. It converts course content in JSON (bilingual English and Urdu) into one HTML file using a bundled template and Node build script. Trigger phrases include "learning file", "study app", "exam prep page", "question bank site", "practice quiz file", "generate a study studio", and "make a learning file for my course".
agent_created: true
---

# Learning Studio

## Initial Response

If the user runs this skill on its own, with no request attached, reply only with:

> I can turn a course into a self-contained study studio: one HTML file with a bilingual question bank, practice mode, timed exams, a printable paper builder, progress insights and a design-system settings tab. Send me the course name and its questions (or say "use the demo") and I will build it.

Otherwise, start on the request.

## What It Produces

A single HTML file (about 420 KB, no network requests, no build step for the learner) containing:

- Splash screen, then a two-step start page: pick a role (Student, Exam candidate, Teacher), then set up that workspace.
- **Student:** practice by unit with MCQs, short answers and long answers; reveal model answers; self-mark written answers; bookmarks and a review queue; timed tests; streak, daily goal, mastery and progress insights.
- **Exam candidate:** everything in Student plus an exam countdown, a full mock preset, best-mock tracking and readiness insights.
- **Teacher:** the full question bank with every answer visible, a paper builder with live printable preview, ready-made paper presets, printable HTML file download, PDF via print dialog, and a coverage report.
- **Settings:** appearance (7 themes, accent presets, light/dark), profile and role, keyboard shortcuts, design system reference tab, and local data export/reset.
- Bilingual interface (English, Urdu, both) and bilingual content pairs, string hash routing (`#/dashboard`, `#/study/1`, `#/exam`, `#/paper`, `#/insights`, `#/settings/design`), local storage persistence, print stylesheet, reduced-motion support.

The app derives every count and preset from the question bank, so any course size works without editing the template.

## Workflow

### Step 1: Collect the content

Write one JSON file with a `course` object and a `units` array. Follow `references/content-schema.md` for every field, default and validation rule. Start from `assets/demo-content.json` when the user has no content yet or asks for a demo.

Minimum shape:

```json
{
  "course": { "code": "CS-101", "title": "Computer Basics" },
  "units": [
    {
      "id": 1,
      "ref": "Ch. 1",
      "title": "Unit 1: Hardware Basics",
      "mcqs": [{ "q": "…", "options": { "a": "…", "b": "…", "c": "…", "d": "…" }, "answer": "b", "explanation": "…" }],
      "sqs": [{ "q": "…", "answer": "…" }],
      "lqs": [{ "q": "…", "keyPoints": { "en": ["…"], "ur": ["…"] } }]
    }
  ]
}
```

When extracting questions from a document, keep the author's wording, one idea per question, four options for every MCQ with exactly one correct key, and a model answer or key-point list for every written question. Write the Urdu side when the source has it; otherwise leave `ur` out and the generator reuses English with a warning.

### Step 2: Build the file

Run the bundled generator from this skill folder:

```bash
node scripts/new-studio.mjs <content.json> <output.html>
```

Options: `--template <path>` to use a different template, `--quiet` for errors and the final line only, `--help` for usage.

The script validates the content, applies course defaults, fills the `{{TOKEN}}` placeholders in the HTML shell, injects `COURSE` and `QUESTION_BANK` between the template's marker comments, guards against em dashes, and prints a summary such as `OK 6 units, 328 questions, 428 KB`. A non-zero exit means the content needs fixing; read the listed errors and correct the JSON, do not patch the generated HTML.

### Step 3: Verify

Run these checks before handing the file over:

1. **Placeholders and stale strings:** the output must contain no `{{…}}` placeholders, no em dashes, and none of the template's demo strings (`Microprocessor`, `CIT-343`, `328`, `six units`, `155`, `8086`).
2. **Browser smoke test:** open the file with Playwright (Chromium) at 1440×900 and 390×844. Walk the splash, all three roles, study, exam builder with the full mock, paper builder with a preset and printable download, coverage, and every settings tab. Require zero console errors and zero horizontal overflow. `references/customize.md` lists the full checklist.
3. **Spacing audit:** if the `spacing-audit` skill is installed, run `node <spacing-audit>/scripts/audit-spacing.mjs <output.html>` and expect 0 off-scale values.

For a quick content-only sanity check, grep the output for the course code and confirm the question total matches the JSON.

### Step 4: Deliver

Present the generated HTML file. In the reply, name the file, the course, the unit and question counts, and mention that it is fully offline and stores progress in the browser under the course's storage key.

## Hard Rules

- **No em dashes (`U+2014`)** in content, course metadata or template copy. Use commas, colons or a middle dot (`·`). The generator rejects them.
- **Do not hand-edit generated HTML for content changes.** Edit the JSON and rebuild. Edit `assets/studio-template.html` only for design or behaviour changes that should apply to future courses, then rebuild and re-verify.
- **Keep the marker blocks intact:** `/* @course:start */ … /* @course:end */` and `/* @bank:start */ … /* @bank:end */`. The generator replaces them.
- **Use `COURSE.*` and derived totals inside the application script**, not `{{TOKEN}}` placeholders (tokens are HTML-escaped and belong in markup). Never hard-code counts, unit id arrays or course names in copy.
- **Keep question ids unique and stable.** Saved progress is keyed by question id under the course's `key`.
- **All four options `a` to `d` are required** on every MCQ, and `answer` must be one of them.
- **The storage key is sanitised** to `A-Za-z0-9._-`; do not rely on other characters.

## Files

| Path | Purpose |
| --- | --- |
| `SKILL.md` | This guide. |
| `scripts/new-studio.mjs` | Node (ESM, no dependencies) generator: validates content, applies defaults, injects course and bank, fills tokens, writes the HTML. |
| `assets/studio-template.html` | The full application with demo course and bank between the marker blocks. The generator replaces both blocks and fills the shell tokens at build time. |
| `assets/demo-content.json` | Two-unit, 18-question bilingual CS-101 demo content. Good starting point for a new course. |
| `references/content-schema.md` | Every content field, bilingual rules, ids, marks, presets, defaults and validation messages. |
| `references/customize.md` | Template layout, placeholders, design system, themes, marks and presets, verification checklist. |

## Anti-Patterns

- **Treating the template as a fixed page.** Numbers such as unit count, totals, preset mixes and paper marks are computed; never type them into copy.
- **Renaming the storage key casually.** It gives every learner a blank workspace.
- **Adding course text to the Design system tab samples.** They must stay course-neutral.
- **Skipping the browser check because the build printed OK.** The build checks content shape, not layout or runtime.
- **Replacing the template's bilingual pairs with single strings in only one language.** The interface supports `EN | اردو | Both`; content should honour it where translations exist.
- **Editing a generated file and expecting the next build to keep the change.** Changes belong in the template or generator.
