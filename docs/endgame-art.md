# Act IV and Finale — generated art

Generated with the built-in image generation tool. No external image API or image search. Files in `avatar-static/opening/art/endgame/` are the production WebP copies; original generated PNG files remain in the workspace. Conversion only resizes the four item sprites and compresses to WebP, preserving generated alpha.

Shared direction: premium realistic hand-painted Hogwarts feature-film concept art; coherent Gothic / Victorian architecture, midnight navy and warm amber light, tactile aged wood, stone, leather and brass. No UI, typography, labels, numbers or watermarks. Game text and exact game states are separate programmatic layers.

| File | Size | Purpose |
|---|---|---|
| doorway.webp | 1672×941 | Library wardrobe opens onto an impossible snowy railway platform. |
| platform.webp | 1672×941 | Empty winter platform with scarlet train, abandoned luggage and suspended snow. |
| lockers.webp | 1672×941 | Exactly nine unlabeled closed doors arranged 3×3. |
| suitcase.webp | 1672×941 | Open leather suitcase with old photograph, envelope and ticket. |
| hearth.webp | 1672×941 | Blue flame containing indistinct male silhouette in Gothic hall. |
| laboratory.webp | 1672×941 | Ritual laboratory, unlit circle and four extinguished braziers. |
| departure.webp | 1672×941 | Train departs deserted platform into warm dawn. |
| vane.webp | 1024×1536 | Full-body original Cornelius Vane, transparent. |
| lantern.webp | 1024×1024 | Railway lantern with scorched wooden handle, transparent. |
| mirror-shard.webp | 1024×1024 | Broken antique mirror with a remnant of gold frame, transparent. |
| ticket.webp | 1024×1024 | Worn unnumbered ivory railway ticket, transparent. |
| coin.webp | 1024×1024 | Old brass coin with a square hole, transparent. |
| photo.webp | 1536×1024 | Two school friends, one green scarf; old cracked photographic print for physical prop. |

## Prompt set

All prompts used `illustration-story` for narrative backgrounds, `stylized-concept` for Vane and illustrated `product-mockup` for artifacts.

- **Doorway:** Inside the Hogwarts library at night; tall carved dark oak wardrobe open. Through its broad doorway an impossible snow-covered Victorian platform with yellow lamps and glimpse of a scarlet steam train. Bookcases and Gothic stone arches flank wardrobe, no people. Large readable threshold in middle distance. Quiet dark wood floor below for dialogue. Understated magic, no neon portal. Landscape 16:9.
- **Platform:** Deserted historic King's Cross magical platform at midnight beneath vaulted Victorian iron-and-glass canopy. Scarlet locomotive and dark red carriages at right. Wooden bench and orderly rows of abandoned leather cases left. Empty central platform recedes into blue darkness; suspended tiny snow crystals, haze. Dark quiet bottom quarter, no people/signs/clocks. Landscape 16:9.
- **Lockers:** Victorian magical station luggage room, straight frontal symmetrical view. Exactly nine square steel locker doors in three columns and three rows. Oxidized blue-black steel, worn brass edging/latches, small unlit lamp above each door. Array centered, unobscured. Brick arch, snowy window, side lanterns and quiet foreground. No text/labels/numbers. Landscape 16:9.
- **Suitcase:** Cinematic closeup open weathered brown leather case with brass corners on dark wooden station bench. Upright lid, faded burgundy cloth. Only an aged cracked color photograph of two adolescent schoolboys (one green scarf), a cream envelope and torn old ticket. No writing on any object. Blurred red train and iron canopy behind, no living people or hands. Landscape 16:9.
- **Hearth:** Tall ancient Hogwarts entrance hall at night. Monumental carved stone fireplace central, unnatural cobalt magical flame with indistinct adult male silhouette, unreadable face. Stone arch, dark panels, stairs left and snowy window right. Empty foreground stone floor for later characters. No clock or text. Landscape 16:9.
- **Laboratory:** Secret underground laboratory, low vaulted ceiling, arched alcoves, copper alembics, glass flasks, old parchments with abstract unlettered diagrams. Central broad engraved stone ritual circle and exactly four low brass braziers at its diagonals. Symmetrical wide front view, open center for actor and floor below, no people. Original had flames and glowing sigils. Final precise edit: extinguish all four braziers and all circle glow, preserve bowls, geometry, composition, architecture and materials. Keep readable warm backwall practical light and blue window fill. Landscape 16:9.
- **Departure:** Empty magical Victorian platform under immense iron-and-glass canopy. Scarlet train rear recedes right toward warm golden dawn. Melting snow, wet stone, steam, solitary bench left, no luggage or people. Bittersweet peaceful release, open bottom third. Landscape 16:9.
- **Vane:** Single original seventy-year-old male wizard, tall/slender, pale angular weathered face, high cheekbones, grey eyes, receding combed silver-grey hair, clean-shaven; calm severe scientist. No named actor likeness. Charcoal-black long robes, bottle-green Victorian waistcoat, bronze clasps, heavy shoes, no hat. Slight three-quarter standing, hands relaxed, accurate proportions, head-to-soles within frame. Warm side light, blue fill. Portrait 2:3, genuinely transparent background, no pedestal or shadow plane.
- **Lantern:** One worn dark brass Victorian railway hand lantern with glass panes and golden flame, a scorched blackened wooden carrying handle and visible burn marks. Three-quarter view, entire object visible, fine realistic painterly metal/glass texture. Square transparent canvas, no setting or text.
- **Mirror shard:** One irregular jagged antique mirror shard, remnant of ornate aged-gold filigree frame on one side, smoky silver-blue glass with subtle magical gleam and no identifiable reflection. Diagonal three-quarter view. Square transparent canvas, no setting, text or hands.
- **Ticket:** One old unnumbered horizontal ivory railway card, worn rounded corners, ornate faded burgundy/gold engraved border, punched hole, crease and waterstain. Absolutely no text/letters/numbers. Tilted three-quarter front view. Square transparent canvas, no setting.
- **Coin:** Single thick hammered gold-bronze coin with central square hole open to transparency, ivy and star relief, worn oxidized metal. Slight three-quarter angle shows rim thickness. No text/letters/numerals. Square transparent canvas, no setting.
- **Photo:** Landscape 3:2 aged 1980s color photographic print. Two teen boys 16–17 shoulder-to-shoulder in snowy Gothic school courtyard. Left dark wavy hair and deep-green scarf; right light-brown curly hair and muted burgundy scarf; black school robes, warm modest smiles. Neither depicts a named main-cast character. Waist-up. Thin worn cream border, small lower-left crease not across faces, no words/dates/names/stamps. Flat whole photographic print, no hands or external table.

## Integration notes

Backgrounds preserve 1672×941 framing. Laboratory brazier bowl centers in pixels: (439,436), (1234,436), (252,605), (1420,605). Their flames must be game-state overlays, not embedded still flames. Locker array roughly spans x26–75%, y5–79%; an independent responsive game grid is also possible.

Vane and the four artifacts preserve alpha. Alpha extrema: Vane 0–254; artifact sprites 0–255. All outer edges transparent (occasional alpha1 antialias pixel on lantern/shard corner). No black background was composited into production files.

Reviewed each full generation visually for subject, count/composition and obvious defects, checked dimensions and alpha on saved WebP copies. Exact game labels must never depend on generated glyphs.

## Командный патронус

`avatar-static/opening/art/endgame/patronus.webp`: оригинальный рисунок, встроенная генерация изображений, прозрачный RGBA, 1536×1024. Используется общий серебряный олень; вид патронуса не связан с результатом психологического опроса.

Промпт: hand-painted 2D Hogwarts winter adventure, magnificent full-body silver-blue stag Patronus materializing from luminous fine mist; elaborate natural antlers, three-quarter view, protective stance; visible painterly brushwork, detailed anatomy, cinematic magical glow. Transparent background, no floor, scenery, frame, text or black backdrop. Entire antlers and hooves inside canvas with generous margin. Single centered stag, landscape 3:2, readable silhouette, no plastic 3D rendering.
