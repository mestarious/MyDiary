# Planner and diary screen

Shows the designed planners, diaries and single pages from the public
`mestarious/Assets-` repo. Everything it needs is in this folder, and the same copy is
used in My Diary 360 and Planning 360, so a fix made here can be copied across as is.

```tsx
<Planner app="mydiary" colors={{ bg, ink, card, line, accent }} onClose={close} backRef={plannerBack}
  pdf={phonePdf} fullScreen={phoneFullScreen} />
```

- `Planner.tsx` – the screen: the shelf, the pages, the sticker chooser.
- `planner.ts` – downloads, saving, and the small rules (ticks, stars, next page).
- `planner.css` – its look. The colours come from the app through `colors`.
- `PageTools.tsx`, `tools.css` – the "Aa" sheet (fonts, size, colour, page fit), full screen and the PDF sheet.
- `look.ts` – those choices, kept on the phone under `planner_look`.
- `draw.ts` – draws a page with its writing, for the PDF. A change to how `Sheet` shows a page goes here too.
- `pdf.ts` – puts the drawn pages in a PDF file.
- `phone.ts` – Android's share sheet and full screen, through Capacitor 8.

The app has three jobs besides showing it:

1. Back button: call `backRef.current?.()` first. `true` means the planner used it.
2. Backup: save `exportWriting()`, check with `checkWriting()`, put back with `importWriting()`.
3. Delete everything: also delete the IndexedDB database called `planner`.

New designs and fonts need no app update: add designs to the Assets repo with this app's name in `apps`, and fonts with
`tools/build_writing_fonts.mjs` there.
