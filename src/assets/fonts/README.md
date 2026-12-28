# Inter Tight

The font of the whole site, by The Inter Project Authors, under the
[SIL Open Font License](OFL.txt). It is cut down to the weights and characters
the site uses, from 580 kB to 14 kB. A test fails when a page needs a character
that is missing.

To add one, get `InterTight[wght].ttf` from
[Google Fonts](https://github.com/google/fonts/tree/main/ofl/intertight), then
run this with `fonttools` and `brotli`, and copy the characters to
`unicodeRange` in `astro.config.mjs`:

```bash
fonttools varLib.instancer "InterTight[wght].ttf" wght=400:800 -o range.ttf
pyftsubset range.ttf --flavor=woff2 --no-hinting \
  --layout-features=kern,ccmp,locl,mark --output-file=inter-tight.woff2 \
  --unicodes="U+0020-007E,U+00A9,U+00B0,U+00B7,U+00D7,U+00E9,U+00F1,U+2013,U+2014,U+2018,U+2019,U+201C,U+201D,U+2026,U+2190-2193"
```
