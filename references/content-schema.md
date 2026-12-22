# Content schema

The generator reads one JSON file and writes one HTML file. The JSON has two top-level keys: `course` and `units`. Everything the studio shows about the course (totals, unit counts, preset mixes, paper headers, storage key, download names) is derived from these two keys, so a content file never needs to repeat numbers.

## Minimal example

```json
{
  "course": { "code": "MATH-201", "title": "Linear Algebra" },
  "units": [
    {
      "id": 1,
      "ref": "Ch. 1",
      "title": { "en": "Vectors", "ur": "ویکٹرز" },
      "mcqs": [
        {
          "id": "u1-mcq-1",
          "q": { "en": "Which quantity has both size and direction?", "ur": "کون سی مقدار میں جسامت اور رخ دونوں ہوتے ہیں؟" },
          "options": {
            "a": { "en": "Scalar", "ur": "اسکیلر" },
            "b": { "en": "Vector", "ur": "ویکٹر" },
            "c": { "en": "Matrix", "ur": "میٹرکس" },
            "d": { "en": "Determinant", "ur": "ڈیٹرمنینٹ" }
          },
          "answer": "b",
          "explanation": { "en": "A vector carries magnitude and direction.", "ur": "ویکٹر میں جسامت اور رخ دونوں ہوتے ہیں۔" }
        }
      ],
      "sqs": [
        { "id": "u1-sq-1", "q": "Define a basis.", "answer": "A linearly independent set that spans the space." }
      ],
      "lqs": [
        {
          "id": "u1-lq-1",
          "q": "Explain the rank of a matrix.",
          "keyPoints": {
            "en": ["Dimension of the column space", "Row rank equals column rank"],
            "ur": ["کالم اسپیس کی جہت", "قطار رینک کالم رینک کے برابر ہوتا ہے"]
          }
        }
      ]
    }
  ]
}
```

`assets/demo-content.json` is a complete two-unit, 18-question example in the same shape.

## `course` fields

Every field is optional. Defaults are applied in this order.

| Field | What it controls | Default |
| --- | --- | --- |
| `code` | Course code in the welcome poster, settings rail, coverage eyebrow and printed paper header | `COURSE-101` |
| `title` | Full course name, shown beside the code on the splash, welcome poster and coverage eyebrow | `Sample Course` |
| `brand` | Wordmark in the top bar and the big word on the splash screen | `title` |
| `studio` | Full studio name: browser tab title (`Overview · <studio>`), splash aria label, welcome poster brand | `<brand> Studio` |
| `brandSub` | Small line under the wordmark in the top bar | `<code> Studio` |
| `edition` | Line beside the brand on the welcome poster | `<code> · Course reader` |
| `paperTitle` | Default title in the paper builder and on a printed paper with no title set | `<code> <title> · Practice Paper` |
| `paperInst` | Small institution line at the top of every printed paper and preview sheet | `<code> · <title>` |
| `posterFoot` | Footer line on the splash screen and welcome poster | `Practice bank · model answers · timed mocks` |
| `desc` | `<meta name="description">` | `<code> <title>: a calm, focused study studio with N bilingual practice questions, timed exams and progress insights.` |
| `key` | `localStorage` key for progress, paper settings and profile | `<slug of code>.studio.v3` |
| `slug` | Prefix for downloaded files (`<slug>-practice-paper.html`, `<slug>-progress-YYYY-MM-DD.json`) | slug of `<code>-<title>` |

Rules for `key` and `slug`:

- `key` is sanitised to `A-Za-z0-9._-` because it is also read by the inline script that paints the saved theme before first render. Changing `key` gives a fresh workspace; keep it stable for a course once learners have progress.
- `slug` is slugified (lowercase, hyphens). Set it explicitly if you want short download names.

## `units[]`

| Field | Required | Notes |
| --- | --- | --- |
| `id` | no | Positive integer. Defaults to position + 1. Used in routes (`#/study/2`), saved state and presets. Keep ids contiguous from 1 unless you have a reason not to. |
| `title` | yes | Bilingual pair. A leading `Unit N:` is stripped in compact lists, so write titles as `Unit 1: Computer Hardware Basics`. |
| `ref` (or `bookPages`) | no | Short reference label such as `Ch. 1` or `pp. 35–40`. Shown in unit lists, the unit study header and the coverage table. Leave empty to hide it. |
| `mcqs[]` | no | Multiple-choice questions. |
| `sqs[]` | no | Short-answer questions with a model answer. |
| `lqs[]` | no | Long-answer questions with key points. |

A unit must contain at least one question of any type.

### MCQ object

| Field | Required | Notes |
| --- | --- | --- |
| `id` | no | Default `u<unit>-mcq-<n>`. Must be unique across the whole file. |
| `q` (or `question`) | yes | Bilingual pair. |
| `options` | yes | Object with keys `a`, `b`, `c`, `d`. Each value is a bilingual pair. All four are required. |
| `answer` | yes | One of `a`, `b`, `c`, `d` (case-insensitive). |
| `explanation` | no | Bilingual pair. Shown in the explanation panel after checking the answer. |

### Short-answer object

| Field | Required | Notes |
| --- | --- | --- |
| `id` | no | Default `u<unit>-sq-<n>`. |
| `q` (or `question`) | yes | Bilingual pair. |
| `answer` | yes | Bilingual pair. Model answer shown after revealing; also used in the printed answer key. |

### Long-answer object

| Field | Required | Notes |
| --- | --- | --- |
| `id` | no | Default `u<unit>-lq-<n>`. |
| `q` (or `question`) | yes | Bilingual pair. |
| `keyPoints` (or `points`) | yes | `{ "en": [...], "ur": [...] }`. A plain array or string is copied to both languages. The learner ticks each point as a checklist; the printed answer key lists them. |

## Bilingual pairs

Any text field marked "bilingual pair" accepts either form:

```json
"q": "Plain string used for both languages"
```

```json
"q": { "en": "English text", "ur": "اردو متن" }
```

- Missing `ur` falls back to `en` with a warning.
- Missing `en` falls back to `ur` with a warning.
- A missing required `en` is an error.

The interface itself is translated separately (the `EN | اردو | Both` switch in the top bar). Language settings live in the app, not in the content file.

## Marks and derived totals

| Question type | Marks | Marking |
| --- | --- | --- |
| MCQ | 1 | Auto-marked |
| Short answer | 3 | Self-marked against the model answer (`Got it`, `Partial`, `Review`) |
| Long answer | 6 | Self-marked against the key points checklist |

Paper marks are `mcq × 1 + sq × 3 + lq × 6`.

The app derives every number it shows from the bank at load time:

- `UNITS.length`: unit count in hero copy, unit pickers, coverage cards, settings, presets.
- `TOTAL_Q`: question count in the welcome poster, splash loader, dashboard, coverage, paper builder copy and teacher stats.
- `TOTAL_MCQ`, `TOTAL_SQ`, `TOTAL_LQ`: per-type counts in the teacher dashboard, coverage cells, coverage bars and the candidate feature list.

Never write these numbers into content; they follow the bank automatically.

## Presets

Preset mixes are clamped to the size of the bank, so a small course never advertises questions it does not have.

| Preset | Where | Mix | Time |
| --- | --- | --- | --- |
| Quick quiz (paper) | Paper builder, teacher dashboard, coverage | `min(10, MCQ)` MCQs | 15 min |
| Unit test (paper) | same | `min(15, MCQ)` MCQs + `min(5, short)` short | 45 min |
| Full paper (paper) | same | `min(30, MCQ)` + `min(8, short)` + `min(3, long)` | 90 min |
| Quick check (exam) | Exam builder, dashboard quick quiz | `min(10, MCQ)` MCQs | 10 min |
| Unit drill (exam) | Exam builder | `min(20, MCQ)` + `min(5, short)` | 30 min |
| Full mock (exam) | Exam builder, candidate dashboard | `min(40, MCQ)` + `min(10, short)` + `min(4, long)` | 90 min |

The preset labels (`10 MCQ + 5 short · 45 min`) are generated from the clamped mix, and the paper preset cards show the real marks total.

## Validation

The generator stops with a non-zero exit code and lists every problem it finds:

- `units` is missing or empty.
- A unit has no questions.
- A unit title, question, option, answer or key-point list is missing.
- An MCQ `answer` is not one of `a` to `d`.
- Two questions share an `id`.
- Any em dash (`U+2014`) appears in the content, including in derived fields such as `brand` or `paperTitle`. Replace it with a comma, a colon or a middle dot (`·`).

Warnings do not stop the build:

- A missing Urdu string (English is reused).
- A missing English string where Urdu exists (Urdu is reused).
- Missing `keyPoints.ur` (English is reused).

## Size guidance

- One unit is enough to build; two or more gives the coverage page and paper builder something to filter.
- A typical full course is 6 units with 20 to 30 MCQs, 10 to 20 short answers and 3 to 6 long answers per unit. The original microprocessor studio used this shape (328 questions across 6 units) and the preset mixes above were sized for it.
- Keep ids short and stable. Once learners have progress saved under `key`, renaming a question id orphans that question's record.
