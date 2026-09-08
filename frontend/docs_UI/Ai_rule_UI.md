# UI Guidelines

## 1. Purpose

This document defines the visual and UI design system for the application.

AI coding agents MUST read and follow this document before creating or modifying UI.

The interface is inspired by modern event-ticketing platforms such as Ticketbox, while maintaining its own visual identity.

The design should feel:

* Modern
* Clean
* Energetic
* Friendly
* Premium but accessible
* Content-focused
* Easy to scan
* Trustworthy

The interface must NOT look like a generic AI-generated SaaS dashboard.

---

# 2. Core Design Principles

## 2.1 Content First

The application is an event discovery and ticketing platform.

Prioritize:

1. Event imagery
2. Event name
3. Date and time
4. Location
5. Price
6. Availability
7. Primary action

Do not let decorative UI elements compete with event content.

---

## 2.2 Visual Hierarchy

Every screen should have a clear hierarchy.

Use:

* Typography
* Spacing
* Image size
* Contrast
* Position
* Color

to establish hierarchy.

Do NOT rely on:

* Excessive shadows
* Excessive gradients
* Excessive borders
* Excessive animations

---

## 2.3 Simplicity

Do not add visual elements unless they serve a purpose.

Prefer:

* Clean layouts
* Strong typography
* Consistent spacing
* Clear CTA
* Large imagery
* Simple navigation

Avoid unnecessary decoration.

---

# 3. Brand Colors

The primary visual identity uses green and black.

## 3.1 Primary

```text
#2DC275
```

Name:

`Brand Green`

Use for:

* Primary CTA
* Active navigation
* Selected states
* Important links
* Success states
* Important highlights
* Focus indicators
* Brand elements

Do not use green for every component.

Green should communicate importance or action.

---

## 3.2 Black

```text
#000000
```

Name:

`Brand Black`

Use for:

* Main headings
* Strong text
* Navigation
* High-contrast UI
* Footer
* Important UI sections

---

## 3.3 Dark Gray

```text
#27272A
```

Name:

`Brand Dark`

Use for:

* Dark surfaces
* Secondary dark sections
* Footer surfaces
* Dark cards
* Supporting UI elements

---

# 4. Supporting Colors

The three brand colors above are the primary identity.

Supporting neutral colors may be used when necessary for usability.

Use neutral colors conservatively.

Recommended:

```text
White:
#FFFFFF

Light Background:
#F7F7F7

Muted Background:
#F4F4F5

Border:
#E4E4E7

Secondary Text:
#71717A

Primary Text:
#18181B
```

These colors support the brand palette and should NOT replace it.

---

# 5. Semantic Colors

Semantic colors should communicate meaning.

```text
Success:
#2DC275

Error:
#DC2626

Warning:
#F59E0B

Info:
#2563EB
```

Semantic colors must only be used when their meaning is necessary.

Do not use semantic colors as decorative accents.

---

# 6. Color Usage Ratio

Do not make the UI overwhelmingly green.

Preferred visual balance:

```text
Neutral / White / Black / Dark Gray
        ↓
       ~80%

Brand Green
        ↓
       ~15%

Other semantic colors
        ↓
       ~5%
```

This is a guideline, not a strict mathematical requirement.

The UI should feel like a black/white interface with green identity and emphasis.

---

# 7. Typography

Typography should provide strong hierarchy without becoming overly decorative.

Preferred font:

```text
Inter
```

Alternative:

```text
Inter Tight
```

Use one primary font family consistently.

Avoid mixing many fonts.

---

## 7.1 Heading Scale

Recommended:

```text
Display:
48–64px
font-weight: 700–800

H1:
40–48px
font-weight: 700–800

H2:
32–40px
font-weight: 700

H3:
24–30px
font-weight: 600–700

H4:
20–24px
font-weight: 600
```

Use responsive sizes on smaller screens.

---

## 7.2 Body Text

```text
Large:
18px

Normal:
16px

Small:
14px

Caption:
12px
```

Body text should remain highly readable.

Avoid extremely small text for important information.

---

# 8. Font Weight

Use a limited weight system:

```text
400 → Regular
500 → Medium
600 → Semibold
700 → Bold
800 → Extra Bold
```

Do not use many different weights within the same component.

---

# 9. Spacing System

Use a consistent spacing scale.

Base unit:

```text
4px
```

Recommended:

```text
4px
8px
12px
16px
20px
24px
32px
40px
48px
64px
80px
96px
```

Avoid arbitrary values unless necessary.

---

# 10. Border Radius

The UI should use moderate rounding.

Recommended:

```text
Small:
6px

Medium:
8px

Large:
12px

Extra Large:
16px
```

Do NOT use extreme rounding everywhere.

Avoid:

```text
9999px
```

unless the component is intentionally a pill/badge.

Buttons and cards should NOT automatically become heavily rounded.

---

# 11. Borders

Use borders primarily to establish structure.

Default:

```text
1px solid #E4E4E7
```

Avoid thick borders.

Do not put borders around every section.

Use spacing and background contrast when possible.

---

# 12. Shadows

Shadows should be subtle.

Preferred approach:

```text
No shadow
    ↓
Subtle shadow
    ↓
Medium shadow
```

Use stronger shadows only for:

* Modal
* Dropdown
* Floating menu
* Popover

Do not give every card a shadow.

---

# 13. Layout System

The application should use a content-focused layout.

Recommended maximum content width:

```text
1200–1280px
```

Use responsive horizontal padding:

Desktop:

```text
32–48px
```

Tablet:

```text
24–32px
```

Mobile:

```text
16px
```

---

# 14. Page Structure

A typical page should follow:

```text
Header
    ↓
Hero / Search / Main Context
    ↓
Content Sections
    ↓
Event Discovery
    ↓
Supporting Content
    ↓
Footer
```

Do not force every page into exactly this structure.

Use the structure that best fits the content.

---

# 15. Header / Navigation

The header should be:

* Simple
* Clean
* Easy to scan
* Responsive
* Content-focused

Typical structure:

```text
Logo
Navigation
Search
Location
Authentication
```

Do not make the entire header green by default.

Use green for:

* Active state
* Primary CTA
* Important interaction

---

# 16. Search

Search is one of the most important components of an event platform.

The search interface should be visually prominent.

Recommended:

```text
Search events...
```

Search should support:

* Keyword
* Event
* Category
* Location
* Date

Possible layout:

```text
[ Search events... ]

[ Location ] [ Date ] [ Category ]
```

On mobile, prioritize the search field and move filters into a secondary interaction.

---

# 17. Event Card

Event cards are one of the most important components.

The event image should be the primary visual element.

Recommended hierarchy:

```text
┌──────────────────────────┐
│                          │
│      EVENT IMAGE         │
│                          │
├──────────────────────────┤
│ EVENT TITLE              │
│                          │
│ Date · Time              │
│ Location                 │
│                          │
│ Price                    │
└──────────────────────────┘
```

Prioritize:

1. Image
2. Title
3. Date
4. Location
5. Price

---

## 17.1 Event Card Rules

DO:

* Use strong event imagery
* Keep information concise
* Maintain consistent image ratio
* Make the entire card easy to scan
* Use green for important actions

DO NOT:

* Put too much text inside the card
* Add unnecessary badges
* Add excessive shadows
* Add multiple buttons
* Make every piece of information bold

---

# 18. Event Image Ratio

Use consistent image ratios.

Recommended:

```text
16:9
```

or

```text
4:3
```

Use one primary ratio consistently throughout the application.

Do not randomly mix image ratios.

---

# 19. Event Detail Page

The event detail page should prioritize the event itself.

Recommended hierarchy:

```text
Event Image
    ↓
Event Title
    ↓
Date / Time
    ↓
Location
    ↓
Price / Ticket Information
    ↓
Primary CTA
    ↓
Description
    ↓
Organizer
    ↓
Related Events
```

The primary CTA should be visually clear.

Use:

```text
#2DC275
```

for the primary action.

---

# 20. CTA Buttons

## Primary Button

```text
Background:
#2DC275

Text:
#000000
```

Characteristics:

* Strong
* Clear
* Medium radius
* Comfortable padding
* High contrast

Example:

```text
[ Buy Ticket ]
```

---

## Secondary Button

Use:

```text
White / neutral background
Black text
Subtle border
```

Example:

```text
[ Learn More ]
```

---

## Dark Button

Use:

```text
#000000
```

with:

```text
#FFFFFF
```

text.

Use for secondary high-contrast actions when appropriate.

---

# 21. Button Sizes

Recommended:

```text
Small:
32–36px

Medium:
40–44px

Large:
48–52px
```

Buttons should have enough horizontal padding.

Avoid overly small clickable areas.

---

# 22. Forms

Forms should be simple and readable.

Input structure:

```text
Label
Input
Helper text / Error
```

Avoid placeholder-only forms for important fields.

Use visible labels when possible.

---

# 23. Input Styling

Default:

```text
Background:
#FFFFFF

Border:
#E4E4E7

Text:
#18181B
```

Focus:

```text
Border:
#2DC275
```

Focus states must be clearly visible.

---

# 24. Filters

Filters should be easy to understand.

Possible filters:

```text
Category
Location
Date
Price
Event type
```

Selected filters should use the brand green.

Example:

```text
[ Music ]
[ Sports ✓ ]
[ Theatre ]
```

Do not make every filter a large visual component.

---

# 25. Badges

Use badges only when they communicate useful information.

Examples:

```text
Selling Fast
New
Popular
Sold Out
```

Do not fill the interface with badges.

Recommended badge style:

* Small
* Compact
* High readability
* Moderate radius

---

# 26. Cards

Not every section should be a card.

Use cards for:

* Events
* Ticket options
* Important grouped information
* Floating UI

Do NOT wrap every section in a card.

Prefer:

```text
Section
   ↓
Whitespace
   ↓
Content
```

instead of:

```text
┌─────────────────────┐
│ Section              │
│ Everything is card   │
└─────────────────────┘
```

---

# 27. Section Design

Sections should have strong visual hierarchy.

Example:

```text
Popular Events
Explore events people are enjoying

[Event] [Event] [Event] [Event]
```

Section title:

```text
24–32px
600–700 weight
```

Supporting text:

```text
14–16px
muted
```

---

# 28. Event Discovery

The homepage should prioritize discovery.

Possible sections:

```text
Featured Events
Popular Events
Upcoming Events
Events Near You
Categories
This Weekend
Recommended
```

Do not show too many sections.

Every section should have a clear purpose.

---

# 29. Categories

Categories should be visually easy to scan.

Example:

```text
Music
Sports
Theatre
Comedy
Workshop
Cinema
Family
Other
```

Use simple icons or imagery when appropriate.

Do not make category UI overly decorative.

---

# 30. Responsive Design

The design must be mobile-first.

## Desktop

Use:

```text
4–5 event cards
```

when the content width allows.

## Tablet

Use:

```text
2–4 cards
```

depending on width.

## Mobile

Use:

```text
1–2 cards
```

or horizontal scrolling sections when appropriate.

Do not simply shrink desktop UI.

---

# 31. Mobile Navigation

Mobile navigation should prioritize:

```text
Home
Discover
Tickets
Profile
```

Use a bottom navigation only when it improves usability.

Do not duplicate navigation unnecessarily.

---

# 32. Dark Mode

If dark mode is implemented:

```text
Background:
#000000

Surface:
#27272A

Primary:
#2DC275

Text:
#FFFFFF
```

Use contrast carefully.

Do not turn every component green.

---

# 33. Animation

Animation is secondary.

The application should still feel polished when all animation is disabled.

Use animation only when it improves:

* Feedback
* Navigation
* Hover
* Filtering
* Modal
* Loading
* State transitions

Recommended duration:

```text
Fast:
150ms

Normal:
200–300ms

Slow:
400–500ms
```

Avoid excessive animation.

---

# 34. GSAP

If GSAP is used, use it for purposeful interactions.

Good uses:

* Hero transitions
* Event card hover
* Page transitions
* Scroll interactions
* Filter transitions
* Modal transitions
* Micro-interactions

Do not use GSAP merely because it is available.

The UI should remain usable without animation.

When working with React, prefer lifecycle-safe GSAP patterns such as `useGSAP()` and scoped refs.

---

# 35. AI Implementation Rules

AI coding agents MUST follow this document when creating UI.

Before implementing a new page:

1. Understand the page purpose.
2. Identify the content hierarchy.
3. Reuse existing components.
4. Follow the color system.
5. Follow the spacing system.
6. Follow typography rules.
7. Follow responsive rules.
8. Avoid introducing unnecessary visual patterns.

---

# 36. Component Reuse

Prefer reusable components.

Example:

```text
Button
Input
SearchBar
EventCard
CategoryCard
Badge
Filter
Modal
Navbar
Footer
SectionHeader
```

Do not create visually different versions of the same component without a real requirement.

---

# 37. Design Consistency

The following must remain consistent:

* Color
* Typography
* Spacing
* Border radius
* Button style
* Card style
* Interaction states
* Responsive behavior

A new page should look like it belongs to the same product.

---

# 38. Anti-AI-Generic Rules

The following patterns are prohibited unless explicitly requested:

* Purple gradient backgrounds
* Blue/purple SaaS dashboards
* Glassmorphism
* Excessive glass effects
* Excessive rounded cards
* Excessive pill-shaped controls
* Random colorful gradients
* Decorative blobs
* Excessive floating elements
* Excessive shadows
* Every section wrapped in a card
* Excessive icons
* Generic dashboard sidebars
* Random neon colors
* Unnecessary animations

Do not automatically use these patterns simply because they are common in AI-generated UI.

---

# 39. Visual Personality

The UI should achieve personality through:

```text
Typography
+
Spacing
+
Photography / Event imagery
+
Strong hierarchy
+
Green accent
+
Black contrast
+
Clean layout
```

Do not rely on:

```text
Gradients
+
Glassmorphism
+
Heavy shadows
+
Decorative shapes
```

to create personality.

---

# 40. Design Before Code

Before writing a large UI implementation, AI should reason about:

```text
Purpose
   ↓
Content hierarchy
   ↓
Layout
   ↓
Components
   ↓
Visual hierarchy
   ↓
Responsive behavior
   ↓
Implementation
```

Do not immediately generate code without considering the structure.

---

# 41. Existing Design Takes Priority

When modifying an existing page:

1. Preserve the existing design language.
2. Reuse existing components.
3. Follow existing spacing and typography.
4. Do not redesign unrelated sections.
5. Do not introduce a new visual style without explicit instruction.

---

# 42. Accessibility

All UI must consider accessibility.

Requirements:

* Sufficient text contrast
* Visible focus states
* Keyboard accessibility
* Semantic HTML
* Accessible labels
* Appropriate button sizes
* Alt text for meaningful images
* Do not rely only on color to communicate state

Brand green must not be used as the only indicator of important information.

---

# 43. Final AI Checklist

Before considering a UI implementation complete, verify:

### Visual

* [ ] Uses `#2DC275` as the primary accent
* [ ] Uses black and neutral colors consistently
* [ ] Does not introduce unnecessary accent colors
* [ ] Typography hierarchy is clear
* [ ] Spacing is consistent
* [ ] Border radius is consistent
* [ ] Shadows are subtle

### Layout

* [ ] Content hierarchy is clear
* [ ] Event imagery is prioritized
* [ ] Sections are properly separated
* [ ] UI is not overloaded with cards
* [ ] Desktop layout works
* [ ] Mobile layout works

### Components

* [ ] Existing components were reused
* [ ] Buttons follow the design system
* [ ] Cards follow the design system
* [ ] Forms follow the design system
* [ ] Search follows the design system
* [ ] Filters follow the design system

### AI Style

* [ ] No generic purple SaaS design
* [ ] No unnecessary gradients
* [ ] No excessive glassmorphism
* [ ] No excessive rounded elements
* [ ] No unnecessary decorative elements
* [ ] No unnecessary animations

### Quality

* [ ] Accessible
* [ ] Responsive
* [ ] Consistent
* [ ] Maintainable
* [ ] Visually coherent

---

# 44. Golden Rule

When uncertain about a UI decision:

> Prefer clarity, hierarchy, spacing and consistency over decoration.

The UI should feel like a real, carefully designed ticketing product — not an automatically generated AI template.

The brand identity is:

```text
#2DC275
#000000
#27272A
```

These colors, combined with strong typography, event imagery, whitespace and clear hierarchy, define the core visual language of the product.
