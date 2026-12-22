# Learning Studio

A self-contained, interactive study studio that turns a course question bank into one offline HTML file. It ships with bilingual English and Urdu content, practice by unit, timed exams, printable papers with answer keys, progress insights and a design-system settings tab.

**Open the live demo:** https://iftikhar444.github.io/learning-studio/
**Or open `index.html` locally:** no server, no build step, no account. Progress is stored in your browser.

## What is in this repository

| Path | What it is |
| --- | --- |
| `index.html` | Built demo studio: CS-101 Computer Basics, 2 units, 18 bilingual questions |
| `SKILL.md` | The agent skill that generates a studio from any course content |
| `scripts/new-studio.mjs` | Node generator, zero dependencies |
| `assets/studio-template.html` | Full application template with marker blocks for course config and question bank |
| `assets/demo-content.json` | Source content used to build `index.html` |
| `references/content-schema.md` | Content format reference: fields, bilingual pairs, marks, presets, validation |
| `references/customize.md` | Template layout, design system, themes and verification checklist |

## What the studio includes

- **Start page:** splash, then pick a role (Student, Exam candidate, Teacher) and set up that workspace.
- **Student:** practice by unit with MCQs, short answers and long answers; reveal model answers; self-mark written answers; bookmarks and a review queue; timed tests; streak, daily goal, mastery and progress insights.
- **Exam candidate:** everything in Student plus an exam countdown, a full mock preset, best-mock tracking and readiness insights.
- **Teacher:** the full question bank with answers visible, a paper builder with live printable preview, ready-made paper presets, printable HTML download, PDF via the print dialog, and a coverage report.
- **Settings:** 7 themes, accent presets, light and dark rooms, profile and role, keyboard shortcuts, a design system reference tab, and local data export or reset.
- **Languages:** English, Urdu and both, for the interface and for content pairs.
- **Offline:** one HTML file, no network requests, string hash routing, local storage persistence, print stylesheet and reduced-motion support.

## Build a studio for your own course

1. Write a content JSON file. Start from `assets/demo-content.json` and follow `references/content-schema.md`:

```json
{
  "course": { "code": "CS-101", "title": "Computer Basics" },
  "units": [
    {
      "id": 1,
      "ref": "Ch. 1",
      "title": "Unit 1: Computer Hardware Basics",
      "mcqs": [
        {
          "q": "Which part of a computer carries out arithmetic and logic operations?",
          "options": { "a": "Monitor", "b": "CPU", "c": "Keyboard", "d": "Printer" },
          "answer": "b",
          "explanation": "The CPU fetches, decodes and executes instructions."
        }
      ],
      "sqs": [{ "q": "What is RAM?", "answer": "The working memory that holds running programs and data." }],
      "lqs": [{ "q": "Explain the fetch-decode-execute cycle.", "keyPoints": ["Fetch the instruction", "Decode the opcode", "Execute and store the result"] }]
    }
  ]
}
```

2. Run the generator:

```bash
node scripts/new-studio.mjs my-course.json my-course-studio.html
```

3. Open the output file in a browser. Every count, preset mix, paper header, storage key and download name is derived from your content.

## How the template works

`assets/studio-template.html` holds the whole application: design tokens and CSS, the shell, the course config and question bank between `/* @course:start */ … /* @course:end */` and `/* @bank:start */ … /* @bank:end */`, and the application script. The generator validates the content, applies course defaults, fills the `{{TOKEN}}` placeholders in the shell, injects the course config and bank, and refuses em dashes. See `references/customize.md` for the token list, design system notes and the verification checklist.

## GitHub Pages

The demo is served from the `main` branch root. To re-enable or change it: repository **Settings → Pages → Build and deployment**, Source **Deploy from a branch**, Branch **main**, folder **/(root)**, then Save.

## Credits

Design system, layout and copy by the Learning Studio project. Fonts are system and web-safe fallbacks so the file stays fully offline.
