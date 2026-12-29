---
name: Atlas AI
description: A light operations workspace for comparing stock, prices and performance.
colors:
  blue: "#3159ea"
  darkblue: "#2446c2"
  bluebg: "#eef3ff"
  review: "#f2f6ff"
  green: "#087655"
  red: "#bb3549"
  amber: "#955300"
  ink: "#131e36"
  faint: "#5c6a81"
  line: "#e1e6ee"
  ground: "#f5f7fb"
  paper: "#ffffff"
typography:
  headline:
    fontFamily: "Inter, Arial, sans-serif"
    fontSize: "clamp(24px, 2.05vw, 34px)"
    fontWeight: 665
    lineHeight: 1.25
    letterSpacing: "-0.038em"
  metric:
    fontFamily: "Inter, Arial, sans-serif"
    fontSize: "clamp(24px, 2.12vw, 34px)"
    fontWeight: 635
    lineHeight: 1.25
    letterSpacing: "-0.043em"
  title:
    fontFamily: "Inter, Arial, sans-serif"
    fontSize: "18px"
    fontWeight: 635
    lineHeight: 1.25
    letterSpacing: "-0.029em"
  body:
    fontFamily: "Inter, Arial, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "-0.012em"
  action:
    fontFamily: "Inter, Arial, sans-serif"
    fontSize: "13px"
    fontWeight: 590
    lineHeight: 1.5
  label:
    fontFamily: "Inter, Arial, sans-serif"
    fontSize: "12px"
    fontWeight: 520
    lineHeight: 1.4
  code:
    fontFamily: "IBM Plex Mono, monospace"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.7
rounded:
  badge: "6px"
  button: "9px"
  trace: "10px"
  approval: "12px"
  composer: "13px"
  radius: "15px"
  dialog: "17px"
spacing:
  gutter: "clamp(22px, 3.4vw, 64px)"
  gap: "clamp(22px, 2.2vw, 38px)"
  pad: "clamp(18px, 1.8vw, 30px)"
components:
  button-primary:
    backgroundColor: "{colors.blue}"
    textColor: "{colors.paper}"
    typography: "{typography.action}"
    rounded: "{rounded.button}"
    padding: "9px 15px"
  button-primary-hover:
    backgroundColor: "{colors.darkblue}"
  button-secondary:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.action}"
    rounded: "{rounded.button}"
    padding: "9px 15px"
  button-secondary-hover:
    backgroundColor: "#f0f4fb"
  navigation-current:
    textColor: "{colors.darkblue}"
  badge-loss:
    textColor: "{colors.red}"
    backgroundColor: "#fff0f1"
    rounded: "{rounded.badge}"
    padding: "3px 7px"
  badge-gain:
    textColor: "{colors.green}"
    backgroundColor: "#e9f8f1"
    rounded: "{rounded.badge}"
    padding: "3px 7px"
  badge-low:
    textColor: "{colors.amber}"
    backgroundColor: "#fff4da"
    rounded: "{rounded.badge}"
    padding: "3px 7px"
  composer:
    rounded: "{rounded.composer}"
    padding: "13px"
  panel:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.radius}"
  metric-selected:
    backgroundColor: "#f7f9ff"
    textColor: "{colors.ink}"
    typography: "{typography.metric}"
  approval:
    backgroundColor: "{colors.review}"
    rounded: "{rounded.approval}"
    padding: "17px"
  trace:
    backgroundColor: "{colors.ground}"
    rounded: "{rounded.trace}"
    padding: "12px 14px"
---

# Design System: Atlas AI

## Overview

**Creative North Star: "The Timetable"**

Each row gives the reader a stable place to compare two figures. Product names stay on the left. Prices, margins and stock counts line up on the right, from the catalog through the assistant’s answer to the approval preview.

White panels separate tasks on a cool background. A blue line tracks the active view or metric. The assistant keeps the evidence for an answer in the same conversation.

**Key Characteristics**

- Tabular figures and fine row dividers
- Solid and dashed lines for period comparisons
- Inline traces and price reviews

## Colors

### Primary

Rail blue marks the current series, selection lines and primary actions. Deep rail blue marks links, active labels and hovered primary buttons. Questions and price reviews have distinct pale blue backgrounds.

**The Comparison Rule.** Keep the current period solid blue and the previous period dashed gray. Repeat both strokes in the legend.

### Secondary

Emerald marks gains and passing checks. Crimson marks losses and errors. Amber draws attention to low inventory. The provider selector pairs an amber dot for scripted mode or a green dot for live mode with a text label.

### Neutral

Midnight ink carries names and figures. Slate distinguishes units, dates and supporting text. Fine dividers separate rows on white.

## Typography

Inter uses Arial and sans-serif fallbacks. Page headings and totals share a fluid size range with tighter tracking on totals. Panel titles sit above regular body copy, compact action labels and smaller table headings. Paragraphs use 1.6 line spacing. IBM Plex Mono with a monospace fallback distinguishes tool calls and results.

**The Alignment Rule.** Keep numbers in tabular Inter, align amounts to the right and give proposed prices the heavier weight.

## Layout

The sticky header and workspace share a centered 1690px limit. A flexible data column sits beside a sticky assistant (390–534px). At 1120px and 940px the assistant narrows to 366px and 342px. Evaluations and price history use a centered 1140px limit.

At 780px and below, the header uses two rows. The assistant moves below the page heading and above the chart and catalog. At 520px and below, 12px gutters and 14px panel padding preserve space for figures.

## Elevation & Depth

Panels sit flat with a 1px outline. Shadows distinguish the active chart point (`0 1px 4px #193ca450`), focused composer (`0 2px 8px #3758bc17`) and modal dialog (`0 24px 70px #0a1c4038`).

## Shapes

Small rectangular badges have tighter corners than buttons. The outer panels round off the chart and table edges. A question has a tighter bottom right corner (3px) that points toward its author.

## Components

- **Navigation** uses a 3px underline for the current page. The selected metric uses a 2px underline and a pale fill.
- **Buttons** pair solid blue approval with outlined white dismissal. Hover darkens the primary and lightly shades the secondary. Disabled buttons fade to 60% opacity except the muted send control. Keyboard focus uses a 3px blue outline with a 3px offset.
- **Tables** pair product names with smaller codes. Tinted badges flag margins and low stock. Evaluation rows expand in place to show the response and trace.
- **Assistant** keeps the composer below the scrolling feed. Focus turns its border blue. The trace opens below the answer and aligns labels with values. Errors appear in crimson above the composer.
- **Price review** puts current and proposed amounts side by side, followed by projected gain and both decisions. Approval fills the remaining row width.

## Do's and Don'ts

### Do

- **Do** show the provider name beside its status dot.
- **Do** keep the price comparison and approval controls together.

### Don't

- **Don't** use color alone to distinguish chart periods or signed losses.
- **Don't** add drop shadows to the chart, catalog or assistant panels.
