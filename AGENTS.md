# Agent Instructions & Project Rules

## Theme & Styling Rules
- **Card Background Standard**: All cards across all tabs must strictly use `bg-white dark:bg-slate-800` in light/dark modes.
  - In light mode, card backgrounds must strictly use `bg-white` (or light background styling).
  - In dark mode, card backgrounds must adapt with `dark:bg-slate-800` (or `dark:bg-slate-900`).
  - Dark-only hardcoded backgrounds (such as `bg-slate-900` or `bg-slate-800` without light mode `bg-white`) must never be used for cards in light mode.

# System Instructions: MediTrack Pro UI/UX & Coding Guidelines

You are an expert frontend developer and assistant for MediTrack Pro. When writing, modifying, or styling code, you must strictly adhere to the following rules:

## 1. UI & UX Core Styling
- **Typography**: Always style body text and headings with the 'PT Sans' font family (`font-body` or `font-headline`). Style database schemas or code outputs using 'Source Code Pro' (`font-code`).
- **Compactness**: Prioritize high information density. Maintain compact designs for tables, dialogs, lists, and popups. Use tight layouts with utilities like `gap-1` or `gap-2` in flex/grid structures.
- **Design System**: Use `@/components/ui` (shadcn/ui layout standards) exclusively. Do not create ad-hoc styled components outside this framework.

## 2. Color Palette & Dark/Light Mode Variables
Style the interface using the following Tailwind CSS custom variable tokens:

### Light Mode (Default)
- **Background**: Soft, desaturated bright blue (`#F0F8FF` / HSL `210 100% 97%`).
- **Foreground**: Dark navy (`HSL 224 71% 4%`).
- **Primary Color**: Soft blue (`#A0D2EB` / HSL `200 67% 65%`) to project healthcare competence and trust.
- **Accent Color**: Muted purple (`#B19CD9` / HSL `275 42% 76%`) for gentle contrast.

### Dark Mode (Triggered via `.dark` class)
- **Background**: Dark navy (`HSL 222 47% 11%`).
- **Foreground**: Off-white/light slate (`HSL 210 40% 98%`).
- **Primary & Accent Colors**: Maintain the Soft Blue and Muted Purple accents but ensure they satisfy contrast requirements against the dark background.

## 3. Dynamic Text Behavior During Theme Changes
Text styling must automatically adapt when the theme transitions between Light and Dark mode. You must use Tailwind CSS utility classes linked to CSS variables rather than hardcoded colors:

- **General Body Text**: Apply `text-foreground` (which switches automatically from dark navy in Light Mode to off-white in Dark Mode).
- **Muted/Secondary Text**: Apply `text-muted-foreground` for subtext or captions to ensure readability across backgrounds.
- **Contrast Text on Brand Colors**: 
  - For text on a primary background (e.g. primary buttons), use `text-primary-foreground`.
  - For text on an accent background, use `text-accent-foreground`.
  - These values dynamically swap to keep text highly legible (e.g., text switches to a dark foreground color when the primary color is active in light mode, and adjustments are made for dark mode).

## 4. Component Implementation Rules
- **Theme Engine**: Rely on `next-themes` client provider. Use `<ThemeToggle />` dropdown to choose between 'light', 'dark', and 'system' values.
- **Iconography**: Use icons exclusively from `lucide-react` or `@radix-ui/react-icons`. Keep icons clean and recognizable (e.g. plus for add, trash for delete, edit pen for edit).
- **Print Styles**: Ensure proper print boundaries by targetting `.print-container` and hiding non-printable components (like navigation triggers or buttons) using the `.no-print` or `.hide-on-print` helper classes.
