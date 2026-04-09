# Design System Specification: The Forensic Architect

## 1. Overview & Creative North Star
The "Forensic Architect" is the Creative North Star for this design system. In a world of black-box AI, this system aims to feel like a high-end digital dossier—authoritative, transparent, and surgically precise. We move away from the "chat bubble" cliché toward an editorial, data-dense environment that prioritizes the *path* to a conclusion as much as the conclusion itself.

The system breaks the "template" look through **Intentional Asymmetry**. Rather than perfectly centered grids, we use weighted left-hand margins and varying card widths to guide the eye through complex reasoning chains. This isn't just a UI; it's a workspace for critical thinking.

## 2. Colors & Tonal Depth
We utilize a "Deep-Obsidian" palette. Our goal is to achieve depth through luminance shifts rather than structural lines.

### The "No-Line" Rule
**Strict Mandate:** Designers are prohibited from using 1px solid borders to define sections. Boundaries must be established via background color shifts.
- A `surface-container-low` section should sit directly against a `surface` background. 
- Use the `surface-container` tiers (Lowest to Highest) to create "nested" depth.

### Surface Hierarchy
- **Primary Background (`surface`):** #131315. The canvas.
- **Sectioning (`surface-container-low`):** #1c1b1d. For broad grouping of content.
- **Actionable Cards (`surface-container-high`):** #2a2a2c. For reasoning nodes.
- **Floating Modals/Popovers (`surface-container-highest`):** #353437.

### Signature Textures
- **The Obsidian Glow:** For primary CTAs, use a linear gradient from `primary` (#adc6ff) to `primary_container` (#4d8eff) at a 135° angle. 
- **Glassmorphism:** Floating utility bars should use `surface_variant` at 60% opacity with a `24px` backdrop-blur to allow the reasoning logic to bleed through subtly.

## 3. Typography: Editorial Authority
We pair the technical precision of **Inter** with the modern, geometric character of **Manrope** to create an "Editorial Intelligence" aesthetic.

- **The Display Scale (Manrope):** Used for high-level synthesis and data headings. 
    - *Display-Lg (3.5rem):* Reserved for single-word thematic headers.
    - *Headline-Sm (1.5rem):* For primary reasoning conclusions.
- **The Functional Scale (Inter):** Used for the "Audit Trail"—the evidence, facts, and risks.
    - *Body-Md (0.875rem):* The workhorse for reasoning descriptions.
    - *Label-Sm (0.6875rem):* All-caps, tracked out (+5%) for metadata like timestamps or confidence IDs.

**Hierarchy Tip:** Always lead with a `Headline-Sm` in `primary` color to state the "What," followed by `Body-Md` in `on_surface_variant` to explain the "Why."

## 4. Elevation & Depth: Tonal Layering
Traditional drop shadows are too "web-standard." We use **Ambient Lifts**.

- **The Layering Principle:** To lift an element, move it up one step in the surface-container scale. A `surface-container-lowest` card placed on a `surface-container-low` background creates a natural, "inset" feel.
- **Ambient Shadows:** When a float is required (e.g., a detail flyout), use a shadow with a 40px blur at 6% opacity. The shadow color must be a tinted version of `surface_container_highest`, never pure black.
- **The "Ghost Border":** If a container requires a border for accessibility (e.g., an input field), use `outline_variant` at 15% opacity. It should be felt, not seen.

## 5. Components & Patterns

### Cards & Reasoning Nodes
- **Rule:** No divider lines. Use `1.5rem` (24px) of vertical white space to separate logic blocks.
- **The Reasoning Header:** Each card should feature a 4px vertical "intent stripe" on the far left:
    - `tertiary` (Yellow/Orange) for Risks.
    - `error` (Red) for Cons.
    - `primary` (Blue) for Facts.
    - `success-equivalent` (Green) for Pros.

### Buttons
- **Primary:** Gradient fill (`primary` to `primary-container`), no border, `md` (0.375rem) corner radius.
- **Secondary:** Surface-only. `surface-container-highest` background with `on_surface` text.
- **Tertiary:** Text-only in `primary` color. High-tracking (Caps).

### Confidence Badges
- Used for AI certainty levels. Use a `full` (9999px) radius.
- **High Confidence:** `primary_container` background with `on_primary_container` text.
- **Low Confidence:** `surface_variant` background with `outline` text.

### Audit Inputs
- Text fields should be "Bottom-Line Only" or "Ghost-Bordered." Use `surface_container_lowest` for the field fill to create a subtle "carved out" look from the card surface.

## 6. Do’s and Don’ts

### Do:
- **Do** use intentional asymmetry. Align primary text to a 10% left-margin offset to create a sophisticated layout.
- **Do** use `surface_bright` (#39393b) for hover states on cards to create a "breathing" interaction.
- **Do** use `inter` for all data-heavy tables to ensure maximum legibility at small sizes.

### Don’t:
- **Don't** use 100% white (#ffffff) for text. Use `on_surface` (#e5e1e4) to reduce eye strain in deep dark mode.
- **Don't** use standard 1px dividers. If you must separate, use a `2px` height bar of `surface_container_highest` that only spans 40% of the container width.
- **Don't** use "Pop" colors for non-functional elements. Every color in this system (Green, Red, Blue, Yellow) must represent a specific reasoning data type.