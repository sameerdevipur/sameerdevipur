# sameerdevipur.com

Personal website and research notebook for Sameer Devipur. The site is built by
GitHub Pages with Jekyll and uses shared includes for metadata, navigation, the
footer, and analytics consent.

## Local development

Use Ruby 3.3 or 3.4 with Bundler 4 and Node.js 22 or newer. From the project
folder in VS Code, install the dependencies and start a local preview.

```sh
bundle install
npm ci
npx playwright install chromium firefox webkit
bundle exec jekyll serve
```

Open [the local site](http://127.0.0.1:4000/). Edit the source files in the
project folder. Jekyll regenerates `_site/` each time you build. In GitHub Desktop,
review the source changes in the Changes tab before committing.

## Editing the site

| What you want to change                                | Where to edit                                       |
| ------------------------------------------------------ | --------------------------------------------------- |
| Introduction and photo arrangement                     | `index.html` and `assets/css/home.css`              |
| Homepage greetings and animation                       | `assets/js/greeting.js` and `assets/css/home.css`   |
| Section names, links, icons, and homepage descriptions | `_data/sections.yml`                                |
| Page structure and article headings                    | `_layouts/default.html` and `_layouts/article.html` |
| Navigation, metadata, footer, analytics preferences    | `_includes/`                                        |
| Fonts, colours, controls, navigation, shared lists     | `assets/css/style.css`                              |
| Articles, research figures, and games                  | `assets/css/reading.css`                            |
| Startup theme and interactive controls                 | `assets/js/theme-init.js` and `assets/js/site.js`   |

Use `layout: default` for standalone pages. For a new essay, copy an existing
article from `blog/`, `countries/`, or `music/`. Set its title, description,
heading, navigation section, and dates. The layout adds navigation and the date
line. Use the Jekyll `relative_url` filter for local URLs, for example
`{{ '/work.html' | relative_url }}`.

The homepage shows the three most recently updated articles. The blog lists
entries by original publication date. To publish a travel entry, replace the
placeholder with your writing, remove `noindex: true`, add `last_updated`,
and set `og_type: "article"`. The diary will list it automatically.

The photos and research diagrams are in `assets/images/`. Newsreader, DM Sans,
and Noto are hosted locally with their SIL Open Font Licenses in `assets/fonts/`.
The Noto files in `assets/fonts/greetings/` contain only the characters used in
the greetings. When adding a new greeting, check that its characters are included
in the corresponding font file and CSS Unicode range.

The favicon and interface icons come from Phosphor Icons 2.1.1. Their MIT license
is in `assets/icons/LICENSE.txt`.

## Article dates

Written travel and Side Quests articles display a shared date line from
`_includes/article-dates.html`. Set `last_updated: YYYY-MM-DD` in an article's front
matter and update it when editing the article text. Archived blog posts also keep
their original publication date in `published_on`. Game entries use individual
dates in the `article_updates` mapping in `games.html`.

The initial update dates were recovered from Git history by comparing article
text, excluding formatting and template-only edits. These are recorded editorial
dates, not deployment timestamps, and do not change automatically on a rebuild.
Unwritten placeholders remain undated.

## Quality checks

Run all checks from the repository root.

```sh
npm run validate
```

The validation suite checks formatting, JavaScript, CSS, generated HTML, local
links, fragment IDs, and CSS assets. Playwright checks every page for loading errors
and horizontal overflow in desktop Chromium and Firefox and mobile Chromium and
WebKit. Interaction tests cover the greeting animation and name position,
navigation, the theme, disclosures, storage restrictions, JavaScript-disabled
reading, and analytics consent.

To check deployment in a subdirectory, build a second copy outside the project.

```sh
preview=$(mktemp -d)
bundle exec jekyll build --baseurl /sample --destination "$preview"
node tools/check-links.mjs "$preview" /sample/
```

Run the formatter after editing.

```sh
npm run format
```

## Analytics and privacy

Google Analytics is opt-in. The site does not request `gtag.js` until a visitor
allows analytics, defaults Consent Mode storage to denied, respects Global Privacy
Control, and exposes preference withdrawal on `privacy.html`.

The GA4 property itself should use the shortest practical event-data retention
period and should keep advertising personalization disabled. These account-level
settings cannot be enforced from this repository.

## Deployment and security

GitHub Pages builds from the default branch. The site avoids inline executable
JavaScript and only uses build-controlled Liquid JSON-LD blocks. GitHub Pages does
not support arbitrary HTTP response headers, so a response-header Content Security
Policy requires placing a configurable CDN or proxy in front of the site.

The validation workflow runs for every pull request and every push to `main`.
