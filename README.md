# Pärlmasken

Mönster, räkna och logik för åk F–3. Publicerad på https://parlmasken.skolappar.org/

Statisk sajt (HTML/CSS/JS, inga byggsteg).

## Filer

- `index.html` – skärmar och texter
- `style.css` – all stil
- `app.js` – spelstationerna (mönster, växande mönster, räkna till tio, logik, utmaning)
- `core.js` – gemensam motor (spelplan, tumreglage, poäng)
- `ljud/` – rösten: fasta repliker som mp3 (OmniVoice via Shipholms `speak`)
- `kotten/hej.svg`, `icon.svg`, `manifest.webmanifest` – ikoner och PWA

## Röst

Alla repliker är förinspelade mp3 (`ljud/*.mp3`) och spelas med `new Audio()`; ingen
webbläsartalsyntes. Kort attributionsrad i sidfoten, fullständiga licensvillkor i
hopfälld rad ("Licenser"). Saknas en fil spelas inget – texten visas ändå.
