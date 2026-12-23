---
version: alpha
name: Natural Zen
description: A calm, organic visual system for Puzzle Club and its puzzle generators.
colors:
  primary: "#315C4A"
  on-primary: "#F7F5EC"
  secondary: "#A8B9A6"
  on-secondary: "#173C32"
  tertiary: "#D59A7B"
  on-tertiary: "#2E241E"
  neutral: "#F4F1E8"
  surface: "#FCFBF7"
  surface-muted: "#E8EEE6"
  on-surface: "#243B32"
  on-surface-muted: "#52665B"
  accent: "#D6A84F"
  on-accent: "#2E2A1F"
  error: "#A44A3F"
  on-error: "#FFF8F2"
typography:
  display:
    fontFamily: Lora
    fontSize: 64px
    fontWeight: 500
    lineHeight: 1.08
    letterSpacing: -0.03em
  headline-lg:
    fontFamily: Lora
    fontSize: 32px
    fontWeight: 500
    lineHeight: 1.15
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Lora
    fontSize: 24px
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: -0.01em
  body-lg:
    fontFamily: Nunito Sans
    fontSize: 18px
    fontWeight: 400
    lineHeight: 1.65
  body-md:
    fontFamily: Nunito Sans
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.6
  body-sm:
    fontFamily: Nunito Sans
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.5
  label-lg:
    fontFamily: Nunito Sans
    fontSize: 16px
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: 0.02em
  label-md:
    fontFamily: Nunito Sans
    fontSize: 14px
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: 0.02em
  label-sm:
    fontFamily: IBM Plex Mono
    fontSize: 12px
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: 0.08em
rounded:
  none: 0px
  sm: 4px
  md: 8px
  lg: 16px
  xl: 24px
  full: 9999px
spacing:
  base: 8px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 40px
  xxl: 64px
  gutter: 24px
  page-margin: 32px
  content-max: 1200px
motion:
  state-change:
    duration: 160ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 320ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 180ms
    delay: 0ms
    timingFunction: cubic-bezier(0.4, 0, 1, 1)
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label-md}"
    rounded: "{rounded.full}"
    padding: "{spacing.md}"
    height: 48px
  button-secondary:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.on-secondary}"
    typography: "{typography.label-md}"
    rounded: "{rounded.full}"
    padding: "{spacing.md}"
    height: 48px
  button-tertiary:
    backgroundColor: "{colors.tertiary}"
    textColor: "{colors.on-tertiary}"
    typography: "{typography.label-md}"
    rounded: "{rounded.full}"
    padding: "{spacing.md}"
    height: 48px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.xl}"
    padding: "{spacing.lg}"
  card-muted:
    backgroundColor: "{colors.surface-muted}"
    textColor: "{colors.on-surface-muted}"
    rounded: "{rounded.lg}"
    padding: "{spacing.lg}"
  input-field:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    padding: "{spacing.md}"
    height: 48px
  badge:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.full}"
    padding: "{spacing.sm}"
  alert-error:
    backgroundColor: "{colors.error}"
    textColor: "{colors.on-error}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.md}"
    padding: "{spacing.md}"
  navigation:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.on-surface}"
    typography: "{typography.label-md}"
    rounded: "{rounded.lg}"
    padding: "{spacing.md}"
  text-muted:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.on-surface-muted}"
    typography: "{typography.body-sm}"
---

## Overview

Natural Zen is a quiet, organic visual language for Puzzle Club. It combines
warm paper, sage green, forest ink, and a little clay to make puzzle generation
feel unhurried and approachable. The interface should feel like a well-kept
garden table: spacious, tactile, and free of visual noise.

Use natural textures and subtle tonal shifts instead of loud gradients or
heavy decoration. The goal is a calm first impression without sacrificing
clarity, accessibility, or the playful purpose of the puzzles.

## Colors

The palette is grounded in nature but kept light enough for everyday screen
use. Primary forest green anchors actions and headings; sage and clay provide
softer supporting surfaces. Warm neutrals keep the overall experience airy.

- **Primary forest (`#315C4A`)** with ivory text (`#F7F5EC`): main actions and
  strong headings.
- **Sage (`#A8B9A6`)** with deep forest text (`#173C32`): secondary actions and
  gentle highlights.
- **Clay (`#D59A7B`)** with dark umber text (`#2E241E`): tertiary actions and
  warm accents, used sparingly.
- **Paper (`#F4F1E8`)**, **surface (`#FCFBF7`)**, and **muted surface
  (`#E8EEE6`)**: page, card, and recessed backgrounds.
- **Forest text (`#243B32`)** and **muted text (`#52665B`)**: primary and
  secondary reading content.
- **Ochre (`#D6A84F`)** with dark umber text (`#2E2A1F`): small badges and
  celebratory details.
- **Clay red (`#A44A3F`)** with warm white text (`#FFF8F2`): error alerts only.

Maintain at least WCAG AA contrast for text and meaningful controls. Color
should reinforce hierarchy, never be the only way to communicate a state.

## Typography

Lora brings a gentle editorial character to headings, while Nunito Sans keeps
body copy friendly and highly readable. IBM Plex Mono is reserved for small
metadata, grid dimensions, and other technical labels.

- **Display and headlines:** Lora Medium with tight, controlled letter spacing.
- **Body:** Nunito Sans Regular with generous line height and comfortable
  measure; avoid long, dense paragraphs.
- **Labels:** Nunito Sans Bold for actions and IBM Plex Mono for metadata.
  Use sentence case rather than shouting in all caps.

## Layout

Use a fluid, single-column layout on small screens and a responsive grid on
larger screens. Center content within the `content-max` width of 1200px, with
breathing room around every group. An 8px spacing base keeps the rhythm calm
and consistent.

Give sections generous vertical space and cards comfortable internal padding.
Related controls can sit together, but avoid dense dashboards or crowded rows
of options. On mobile, preserve at least 16px of page margin and stack related
content in a logical reading order.

## Elevation & Depth

Natural Zen favors **tonal layers** over dramatic elevation. Use paper and
surface colors to separate regions, with a quiet border or muted surface for
recessed areas. If a shadow is needed, use a very soft, low-opacity forest
shadow rather than a hard offset or dark drop shadow.

Interactive elements may lift slightly on hover, but the resting interface
should remain flat and grounded. Do not use glassmorphism, heavy shadows, or
multiple competing depth levels.

## Shapes

Soft, organic geometry reflects the theme. Use `rounded.full` for buttons and
badges, `rounded.xl` for cards, and `rounded.md` for inputs and alerts. Smaller
radii are reserved for compact details.

Line icons should use rounded caps and joins. Leaf, stone, water, and grid
motifs are welcome when subtle; avoid literal nature illustrations that
compete with puzzle content.

## Motion & Micro-interaction

Motion should feel like a gentle breath, not a performance. Use the
`state-change` token for immediate control feedback and `surface-enter` or
`surface-exit` for larger transitions. Prefer `transform` and `opacity`, and
never animate layout properties.

Keep decorative motion out of the interface. Honor `prefers-reduced-motion`
by removing non-essential movement while preserving clear state changes.

## Voice & Content Strategy

- **Tone of voice:** Calm, clear, and reassuring. Avoid exclamation marks,
  hype, and conversational filler.
- **Capitalization:** Sentence case for headings, buttons, labels, and menu
  items.
- **Terminology:** Use “puzzle” for the generated game and “generator” for the
  tool. Use “Crossword Generator,” “Sudoku Generator,” and “Word Search
  Generator” consistently.
- **Button and action labels:** Use verb phrases that name the outcome, such
  as “Generate a crossword” or “Start a Sudoku,” rather than “OK” or “Submit.”
- **Empty, loading, and error states:** Explain what happened in plain language
  and offer a useful next step. Loading states should be quiet and informative.
- **Numbers, dates, and units:** Use `YYYY-MM-DD` for dates when needed, and
  separate numeric values from units with a space, such as `16 px`.

## Components

- **Buttons:** `button-primary` is the main action, `button-secondary` is a
  supporting action, and `button-tertiary` is reserved for quieter choices.
  Keep labels concise and touch targets at least 48px high.
- **Cards:** `card` holds primary content; `card-muted` is for supporting
  information or recessed groups. Use generous padding and a soft radius.
- **Inputs:** `input-field` uses a readable body style, a clear boundary, and
  a visible focus state. Labels should remain visible rather than relying on
  placeholder text.
- **Badges and alerts:** `badge` is for small status details; `alert-error` is
  for errors that need attention. Neither should dominate the screen.
- **Navigation and secondary text:** `navigation` provides a quiet container
  for navigation; `text-muted` is for supporting copy with sufficient contrast.

## Do's and Don'ts

- Do use generous whitespace, natural tones, and clear reading hierarchy.
- Do maintain WCAG AA contrast and visible keyboard focus.
- Do keep motion restrained and respect reduced-motion preferences.
- Don't use harsh saturated colors, heavy shadows, or busy decorative patterns.
- Don't crowd controls together or rely on color alone to convey meaning.
- Don't introduce a new font, corner style, or animation language without a
  clear reason.
