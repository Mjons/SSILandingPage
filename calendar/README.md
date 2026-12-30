# The Tuesday calendar (ssi.design/tuesday/)

Thirty mornings of *The Debugger*, Issue One. One cover opens a day at 12:47 pm Toronto, 31 December 2026 to 29 January 2027, and links to that day's edition on Panel Haus.

**A closed card shows its cover blurred, and nothing more.** This repository is public, so the covers, style names and links of the days ahead are stored locked in `sealed/`. The build opens only the days that are due. The blurred pictures in `public/tuesday/blur/` are public from the start: they are small and soft enough to show a cover's colours but not its drawing or its title.

## Once
Add the key in `calendar/plain/key.txt` to the repository on GitHub: Settings, Secrets and variables, Actions, New repository secret, name `CALENDAR_KEY`. Keep a copy of the file: without it the sealed days cannot be opened.

## When an edition is finished, or its link is known
1. `python3 calendar/covers.py <folder with the covers>` makes the web sizes and the blurred picture.
2. Put its style and link in `calendar/plain/days.json`.
3. `node calendar/seal.mjs`
4. Commit `calendar/sealed/` and `public/tuesday/blur/`, and merge them to `main` before the day.

A day without a link opens panel.haus/read. A day without a cover stays closed and says so.

## Try it
`CALENDAR_KEY=$(cat calendar/plain/key.txt) CALENDAR_NOW=2027-01-06T18:00:00Z node calendar/reveal.mjs`, then open `/tuesday/index.html` on the dev server.

## The daily build
`.github/workflows/deploy.yml` starts at 12:32 each day and waits for 12:47, because GitHub often starts late. A second one at 13:07 catches a run that was skipped.
