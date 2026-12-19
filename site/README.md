# Personal site template

**The idea:** a one-page personal profile for a student or early-career developer.
It answers four questions a visitor has in a few seconds: who you are, what you
build, what you work with, and how to reach you. There is no backend and no build
step: three plain files and one content file.

## Files

| File | What it does |
| --- | --- |
| `index.html` | The page shell and the "Fill in your details" panel. |
| `styles.css` | Layout, typography and light/dark colours. |
| `content.js` | **Your inputs to fill** — name, role, tagline, about, skills, projects, links. |
| `app.js` | Renders `content.js` on the page and powers the panel. |
| `fonts/` | Bundled Space Grotesk font files (no external requests). |

## Fill it in

**In the browser:** open the page, choose **Fill in your details**, and type into
the inputs. The page updates while you type and the panel's input labels are your
checklist:

- Basics: name, role or headline, short tagline, about you
- Skills: comma-separated list
- Projects: title, description, tags, link (add or remove as many as you like)
- Contact links: email, GitHub URL, LinkedIn URL

Changes are kept in the browser where you made them. To publish them, choose
**Download content.js** and replace `site/content.js` in this repository with the
downloaded file.

**In the file:** edit the values in `content.js` directly. Clear any field to hide
it from the page; empty sections stay hidden. Keep links as full `https://` URLs.

## Sections

1. Hero — name, role, tagline
2. About — a short paragraph
3. Selected work — a list of projects with tags and optional links
4. Skills — a row of tags
5. Contact — email, GitHub, LinkedIn
