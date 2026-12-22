# Streaks

A calm, offline-first habit tracker you install on your phone. Check off habits with one tap, watch your streaks grow, and see your progress over time. No account, no server, no tracking: your data stays on your device.

**Live demo:** https://djatwz.github.io/streaks/

![Streaks preview](public/og-image.png)

## Features

- **Habits your way**: name, 8 colors, 16 hand-drawn SVG icons, and a schedule of every day, specific weekdays, or X times per week. Optional daily goal (for example, 8 glasses of water).
- **Today view**: big tappable cards. Tap to check off or count up, with a fill animation, haptic feedback (where supported), and undo.
- **Honest streaks**: current and best streak for every habit. Days a habit isn't scheduled never break a streak, and weekly habits keep streaks in weeks.
- **Habit detail**: a GitHub-style 6-month heatmap (tap any day to fix your history), completion rate, and a 12-week bar chart. Both charts are hand-rolled SVG.
- **Stats**: today's progress ring, last-7-days completion, your strongest habit, and longest current streak.
- **Organize**: reorder by dragging or with the up/down buttons, archive, or delete. Every destructive action asks for confirmation in the page.
- **Local reminders**: set a time per habit and turn reminders on. These are local notifications that only fire while the app is open or installed and running. There are no fake push notifications.
- **Backup**: export and import your data as JSON.
- **First run**: three suggested habits you can add in one tap.
- **English / Spanish**: the language follows your device and can be changed in Settings. Dates are formatted for your locale, and weeks start on Monday in Spanish.
- **Light and dark themes**: follow the system by default.
- **Accessible and mobile-first**: bottom tab bar, safe-area insets, keyboard and screen-reader support, and `prefers-reduced-motion` support.
- **Installable PWA**: works fully offline after the first load.

## Tech stack

- React 18 + TypeScript (strict)
- Vite 5 + `vite-plugin-pwa` (Workbox service worker, web manifest)
- Tailwind CSS 3
- `idb-keyval` for IndexedDB storage, mirrored to localStorage as a fallback
- Vitest for unit tests
- Self-hosted fonts: Outfit (display) and Figtree (body) via Fontsource

Date and streak logic lives in pure functions in `src/lib/`. All calendar math works on local `YYYY-MM-DD` keys converted to UTC midnight, so daylight-saving changes can never skip or double-count a day.

## Run it locally

Requires Node 18+.

```bash
npm i          # install dependencies
npm run dev    # start the dev server (http://localhost:5173/streaks/)
npm test       # run the unit tests
npm run build  # type-check and build to dist/
npm run preview  # serve the production build
```

`npm run icons` regenerates the PNG icons and Open Graph image (no extra dependencies).

## Install on your phone

1. Open https://djatwz.github.io/streaks/ on your phone.
2. **iPhone (Safari):** tap **Share**, then **Add to Home Screen**.
3. **Android (Chrome):** tap the **⋮** menu, then **Install app** (or **Add to Home screen**).
4. Launch Streaks from your home screen. It runs full-screen and works offline.

## Deploy

The app is built for GitHub Pages at `/streaks/` (`base` in `vite.config.ts`, matching the PWA `scope` and `start_url`). Publish the contents of `dist/` to that path.

## Author

Julian Tellez

## License

[MIT](LICENSE)
