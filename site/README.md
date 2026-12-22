# Personal site template

**The idea:** a one-page personal profile for a student or early-career developer.
It answers four questions a visitor has in a few seconds: who you are, what you
build, what you work with, and how to reach you. There is no backend and no build
step: plain static files and one content file.

The published page is **read-only**: visitors cannot edit it from a browser.
All text comes from `content.js`, so changes are made in the repository, never on
the live page.

## Files

| File | What it does |
| --- | --- |
| `index.html` | The page shell. |
| `styles.css` | Layout, typography and light/dark colours. |
| `content.js` | **Your inputs to fill** — name, role, tagline, about, skills, projects, links. |
| `app.js` | Renders `content.js` on the page. |
| `fonts/` | Bundled Space Grotesk font files (no external requests). |

## Fill it in

Edit the values in `content.js` directly and save the file. This list is your
checklist of what `content.js` holds:

- Basics: name, role or headline, short tagline, about you
- Skills: list of skill names
- Projects: title, description, tags, link (add or remove as many as you like)
- Contact links: email, GitHub URL, LinkedIn URL

Clear any field to hide it from the page; empty sections stay hidden. Keep links
as full `https://` URLs.

## Sections

1. Hero — name, role, tagline
2. About — a short paragraph
3. Selected work — a list of projects with tags and optional links
4. Skills — a row of tags
5. Contact — email, GitHub, LinkedIn
