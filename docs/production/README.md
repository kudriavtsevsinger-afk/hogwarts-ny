# Production kit

Voice manifest: 320 stable IDs. Existing recordings keep numbers 001–043; Archived entries are never played; 317–320 explain the new cooperative games. New files start at 044. Text is extracted from the current game; emotion directions are editorial. When updating dialogue preserve existing IDs rather than silently renumbering a delivered recording brief.

Run from repository root (Node and Python with reportlab, Pillow, PyMuPDF; Noto fonts):

```sh
node docs/production/extract.mjs
node docs/production/export-rules.mjs
python docs/production/build-manifest.py
python docs/production/build-docs.py
python docs/build-act2-print.py
python docs/production/build-print.py
```

The manifest builder preserves delivered numbers and appends new lines. Existing archives must be regenerated: ritual margins now describe Patronus cooperation.

Outputs: `output/game-kit/`. Keep the answer guide and voice script away from the players. `print/ALL-player-materials-A4.pdf` contains the 44 player-facing pages only. Upload the six unchanged painting files to their matching Letary projects.

Emotion sheets: `avatar-static/opening/art/emotions/`. Three equal columns, transparent full-body NPCs or opaque framed portraits. Shared renderer preserves stage, actor baseline and aspect ratio; only opacity changes. Original player expressions and the existing Hagrid, McGonagall and Dumbledore sheets are preserved.
