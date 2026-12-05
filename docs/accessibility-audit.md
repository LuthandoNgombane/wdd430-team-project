# Accessibility audit

Checked against the accessibility rules in the design plan and the constitution.

## Lighthouse (Accessibility score)

Run in Chrome DevTools, mobile and desktop, keeping the lower score.

Every page meets the 95 target. No code changes were needed.

## Keyboard-only tasks

Completed with Tab, Shift+Tab, Enter, Space, Escape and the arrow keys, with no mouse:

- Sign up and sign in
- Create a listing
- Send a borrow request
- Approve a request

## Manual checks

- Skip link appears on first Tab and moves focus to the main content
- Focus ring is visible on every interactive element
- One `h1` per page, with no skipped heading levels
- Every form field has a visible label
- At 200% zoom nothing overlaps, no sideways scroll, and all buttons stay reachable

## Lighthouse (mobile, all categories)

Home page of the live site, Chrome incognito window.

| Category | Score |
| --- | --- |
| Performance | 92 |
| Accessibility | 100 |
| Best Practices | 100 |
| SEO | 100 |

Our strongest categories are Accessibility, Best Practices and SEO (100), and our weakest is Performance (92).