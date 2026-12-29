# Redesign brief for Claude Code

Redesign the portfolio site in this repo (deployed at https://kmao.dev/) to look and behave like the reference page, `redesign-reference.html`.

## How to work

1. Read this repo first: framework, build and deploy setup, current components and content.
2. Read `redesign-reference.html` in full. It is a self-contained page with all the CSS, JS and SVG. Open it in a browser too.
3. Rebuild it using this repo's existing framework and conventions. Do not just drop the HTML file in as the site.
4. Work on a new branch. Do not push to the deploy branch or deploy until I say so.
5. When done, run it locally, check it at 1440px, 1024px and 390px wide, and show me.

Where this brief and the reference disagree, ask me.

## What I want kept

- My current colors: black, white and light grays. Light theme only.
- The text that types out on load. It skips on a key press, click, wheel or touch.

## Page order

1. **Hero**: typed intro.
2. **Projects**: scrolling down moves sideways through 4 panels: Polymarket Incentives Bot, Buckets, Kazaam, Database Health Platform.
3. **Internships**: the same sideways scroll through Abridge, Genius Sports, Fidelity, Students Who Sit.
4. **Contact and skills**, ending with a footer line: city, live Eastern time, last updated.

Remove Raft, Centi, dense passage retrieval and the "Portfolio Site" project.

## Behavior

- Sideways scroll: the section is pinned while vertical scroll drives horizontal movement. Only at 900px wide and 620px tall or more; otherwise panels stack. Keyboard focus scrolls to its panel.
- Architecture diagrams draw themselves when they come into view.
- Nav links scramble on hover; diagrams and buttons get corner brackets.
- With reduced motion on, skip the typing, drawing and scrambling.
- No horizontal page overflow at any width. Wide diagrams scroll inside their own box on phones.

## Content rules

- Use the reference for wording and numbers. If this repo has different figures (Polymarket stats, Abridge dates), list the differences for me and don't pick silently.
- Don't invent accomplishments, numbers or "what I learned" lines.
- Don't add my phone number.

## Check with me before deploying

The Kazaam (Genius Sports) and Database Health Platform (Fidelity) diagrams were drawn from resume bullets, so some connections are guesses. They may also show internal detail my employers don't want public. Ask me to confirm both before anything goes live.
