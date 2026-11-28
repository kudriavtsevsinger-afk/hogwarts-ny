# Act III artwork

Generated with the built-in image generator for this project. Original outputs remain in `generated_images/`; shipped files are WebP, preserving alpha where present. No artwork was drawn using SVG placeholders.

All shipped assets live in `avatar-static/opening/art/act3/`.

| File | Dimensions | Format | Art direction |
| --- | --- | --- | --- |
| library.webp | 1672 × 941 | RGB | Wide Hogwarts library, soaring Gothic arches and oak bookcases, blank open books with crystalline ice veins, amber candles / blue moonlight, clear space for character overlay. |
| restricted.webp | 1672 × 941 | RGB | Restricted stacks, torn book spine, four books with ribbon and envelope in the second from left, candlelit writing desk and iron gate. |
| pince.webp | 1024 × 1536 | RGBA | Full-body librarian holding leather book. Image edit from the user-supplied `upload/image(6).png`; preserves face, distinctive sculptural feathered hat and black dress; realistic 2D painterly style, transparent background. |
| broom.webp | 1024 × 1536 | RGB | Castor Broom, elderly archivist dozing in carved chair with book on knees, wine/brown scholar robes and reading glasses, ornate gilded rectangular frame. |
| vane.webp | 1024 × 1536 | RGB | Letitia Vane in emerald velvet gown, Victorian hair and folding fan, green tapestry, matching gilded rectangular frame. |
| thorn.webp | 1024 × 1536 | RGB | Silas Thorn, young adult wizard in blue velvet with tawny owl on shoulder, matching gilded rectangular frame. |
| candle.webp | 1254 × 1254 | RGBA | Clear golden flame, ivory beeswax candle in engraved low brass chamber candlestick, isolated transparent game artifact. |
| parchment.webp | 1254 × 1254 | RGBA | Antique partly unrolled blank parchment, green ribbon and brass clasp; translucent free edge with tiny blue magical motes, isolated transparent game artifact. |

Prompt constraints throughout: cinematic realistic 2D illustration / oil painting, natural proportions, rich tactile wood/leather/cloth/brass, restrained gold accents, amber light against cold blue winter night, no UI, lettering, watermark or plastic CGI. Portrait images deliberately have no names; game and PDF typography provide exact labels separately.

Transparency checks: candle and parchment alpha range 0–255; Pince 0–254, with alpha 0 outside the figure. Source color under transparent pixels is irrelevant and must not be composited onto black before display. Use proportional `object-fit: contain`, not stretched dimensions.

Pince was successfully created from the provided image after two text-only attempts were rejected by the image tool; neither rejected attempt produced a shipped asset.
