#!/usr/bin/env python3
"""Render 'The World in One Day' - Sunday 6 December 2026 - as one 1024x1024 PNG.

Local authoring tool (Pillow). The shipped entry is main.py, which restores the
exact PNG bytes from entry.png.b64 with the standard library only, so the graded
run needs no network and no installed packages.

Stories were checked on 6 Dec 2026 against Reuters, BBC News, AP, Al Jazeera
and Formula 1 reporting of that day; see README.md for the source list. Claims
that were not independently verified are labelled as claims in the image.
"""
from PIL import Image, ImageDraw, ImageFont

W = H = 1024
INK = (24, 28, 38)
PAPER = (250, 247, 238)
NAVY = (16, 32, 58)
RED = (178, 34, 34)
GOLD = (214, 164, 32)
TEAL = (0, 110, 110)
GREY = (92, 98, 110)

SERIF_B = "/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf"
SANS_B = "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"
SANS = "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf"


def font(path, size):
    return ImageFont.truetype(path, size)


def wrap(draw, text, fnt, max_w):
    lines, cur = [], ""
    for word in text.split():
        trial = (cur + " " + word).strip()
        if draw.textlength(trial, font=fnt) <= max_w or not cur:
            cur = trial
        else:
            lines.append(cur)
            cur = word
    if cur:
        lines.append(cur)
    return lines


def icon_building(d, x, y, s, c):
    # damaged apartment block
    d.rectangle([x, y + s * 0.15, x + s * 0.62, y + s], fill=c)
    d.polygon([(x + s * 0.62, y + s * 0.15), (x + s, y + s * 0.55),
               (x + s, y + s), (x + s * 0.62, y + s)], fill=(120, 120, 125))
    for r in range(3):
        for col in range(2):
            wx = x + s * (0.12 + col * 0.28)
            wy = y + s * (0.28 + r * 0.24)
            d.rectangle([wx, wy, wx + s * 0.16, wy + s * 0.15], fill=PAPER)
    d.polygon([(x - s * 0.05, y + s), (x + s * 0.35, y + s * 0.82),
               (x + s * 0.7, y + s)], fill=(150, 140, 125))


def icon_mine(d, x, y, s, c):
    d.polygon([(x, y + s), (x + s * 0.45, y + s * 0.1), (x + s, y + s)], fill=c)
    d.polygon([(x + s * 0.33, y + s * 0.32), (x + s * 0.45, y + s * 0.1),
               (x + s * 0.58, y + s * 0.32)], fill=PAPER)
    d.rectangle([x + s * 0.38, y + s * 0.68, x + s * 0.55, y + s], fill=INK)


def icon_tanker(d, x, y, s, c):
    d.polygon([(x, y + s * 0.62), (x + s, y + s * 0.62),
               (x + s * 0.88, y + s * 0.88), (x + s * 0.12, y + s * 0.88)], fill=c)
    d.rectangle([x + s * 0.72, y + s * 0.3, x + s * 0.88, y + s * 0.62], fill=INK)
    for fx in (0.22, 0.45):
        d.polygon([(x + s * fx, y + s * 0.62), (x + s * (fx + 0.09), y + s * 0.18),
                   (x + s * (fx + 0.2), y + s * 0.62)], fill=(232, 116, 18))
        d.polygon([(x + s * (fx + 0.05), y + s * 0.62),
                   (x + s * (fx + 0.1), y + s * 0.36),
                   (x + s * (fx + 0.15), y + s * 0.62)], fill=GOLD)
    d.line([x, y + s * 0.97, x + s, y + s * 0.97], fill=TEAL, width=5)


def icon_flood(d, x, y, s, c):
    d.polygon([(x + s * 0.18, y + s * 0.42), (x + s * 0.5, y + s * 0.12),
               (x + s * 0.82, y + s * 0.42)], fill=RED)
    d.rectangle([x + s * 0.28, y + s * 0.42, x + s * 0.72, y + s * 0.72], fill=c)
    import math
    for wy in (0.8, 0.92):
        pts = [(x + s * k / 40, y + s * wy + 4 * math.sin(k / 40 * 6.28 * 2))
               for k in range(41)]
        d.line(pts, fill=TEAL, width=6)


def icon_phone(d, x, y, s, c):
    d.rounded_rectangle([x + s * 0.22, y, x + s * 0.78, y + s], radius=12, fill=c)
    d.rectangle([x + s * 0.29, y + s * 0.1, x + s * 0.71, y + s * 0.82], fill=PAPER)
    d.ellipse([x + s * 0.08, y + s * 0.08, x + s * 0.92, y + s * 0.92], outline=RED, width=7)
    d.line([x + s * 0.18, y + s * 0.82, x + s * 0.82, y + s * 0.18], fill=RED, width=6)
    f = font(SANS_B, int(s * 0.3))
    d.rectangle([x + s * 0.33, y + s * 0.34, x + s * 0.67, y + s * 0.58], fill=PAPER)
    d.text((x + s * 0.5, y + s * 0.46), "16", font=f, fill=INK, anchor="mm")


def icon_car(d, x, y, s, c):
    # low open-wheel racer: nose, cockpit hump, rear wing
    d.polygon([(x, y + s * 0.72), (x + s * 0.42, y + s * 0.64),
               (x + s * 0.55, y + s * 0.46), (x + s * 0.72, y + s * 0.46),
               (x + s * 0.8, y + s * 0.64), (x + s, y + s * 0.64),
               (x + s, y + s * 0.8), (x, y + s * 0.8)], fill=c)
    d.rectangle([x + s * 0.86, y + s * 0.28, x + s, y + s * 0.4], fill=INK)
    d.rectangle([x + s * 0.9, y + s * 0.4, x + s * 0.96, y + s * 0.64], fill=INK)
    for wx in (0.22, 0.76):
        d.ellipse([x + s * wx - 13, y + s * 0.72, x + s * wx + 13, y + s * 0.72 + 26],
                  fill=INK)
        d.ellipse([x + s * wx - 5, y + s * 0.72 + 8, x + s * wx + 5, y + s * 0.72 + 18],
                  fill=PAPER)


PANELS = [
    ("GAZA CITY", RED, icon_building,
     "Hamas military chief killed in Israeli strike",
     "Israel killed Nafez Sabih, the fifth Hamas military leader since 2023; "
     "Hamas confirmed his death. Six people died, including two children."),
    ("PAKISTAN", (146, 96, 20), icon_mine,
     "8 hostages killed in Reko Diq mine attack",
     "Militants stormed the copper-gold mine in Balochistan; officials said "
     "the siege ended with eight hostages dead and workers freed."),
    ("STRAIT OF HORMUZ", TEAL, icon_tanker,
     "Iran says 5 oil tankers caught fire",
     "Tehran's claim was not independently verified. UK maritime officials "
     "reported separate tanker strikes near Fujairah."),
    ("ECUADOR", (30, 120, 70), icon_flood,
     "El Nino floods: 1 dead, 3 missing",
     "Floods and landslides hit the coast as the strongest El Nino on "
     "record intensified, expected to peak in December-January."),
    ("AUSTRALIA", (90, 60, 160), icon_phone,
     "1.5 million under-16 accounts removed",
     "Meta reported barring 1,536,000 Facebook and Instagram accounts in "
     "the first year of the world-first youth social media ban."),
    ("ABU DHABI - FORMULA 1", INK, icon_car,
     "Verstappen wins F1 finale with late pass",
     "He passed Piastri on the penultimate lap; champion Kimi Antonelli "
     "finished third as the 2026 season closed."),
]


def panel(d, x, y, w, h, place, colour, icon, head, body):
    d.rectangle([x, y, x + w, y + h], fill=(255, 255, 255), outline=(205, 198, 180), width=2)
    d.rectangle([x, y, x + w, y + 34], fill=colour)
    d.text((x + 14, y + 17), place, font=font(SANS_B, 21), fill=(255, 255, 255), anchor="lm")
    icon(d, x + 16, y + 52, 92, colour)
    hx = x + 124
    hy = y + 50
    for line in wrap(d, head, font(SERIF_B, 30), w - 140):
        d.text((hx, hy), line, font=font(SERIF_B, 30), fill=INK)
        hy += 34
    by = max(hy + 4, y + 150)
    for line in wrap(d, body, font(SANS, 20), w - 28)[:3]:
        d.text((x + 14, by), line, font=font(SANS, 20), fill=(52, 58, 70))
        by += 25


def main():
    img = Image.new("RGB", (W, H), PAPER)
    d = ImageDraw.Draw(img)
    d.rectangle([0, 0, W, 128], fill=NAVY)
    d.text((W // 2, 44), "THE WORLD IN ONE DAY", font=font(SERIF_B, 52),
           fill=(255, 255, 255), anchor="mm")
    d.text((W // 2, 98), "SUNDAY  6  DECEMBER  2026", font=font(SANS_B, 34),
           fill=GOLD, anchor="mm")
    margin, gap = 24, 16
    pw = (W - margin * 2 - gap) // 2
    ph = 252
    top = 144
    for i, p in enumerate(PANELS):
        x = margin + (i % 2) * (pw + gap)
        y = top + (i // 2) * (ph + gap)
        panel(d, x, y, pw, ph, *p)
    ty = top + 3 * (ph + gap)
    d.rectangle([margin, ty, W - margin, ty + 62], fill=NAVY)
    d.text((W // 2, ty + 20),
           "ALSO SUNDAY: Beirut protests enter a sixth day  |  Gambia awaits its marble-vote result",
           font=font(SANS_B, 19), fill=(255, 255, 255), anchor="mm")
    d.text((W // 2, ty + 46),
           "Ukraine rations power after the Kaniv dam strike  |  Sources: Reuters, BBC, AP, Al Jazeera, F1",
           font=font(SANS, 18), fill=(205, 215, 235), anchor="mm")
    img.save("entry.png", optimize=True)
    print("wrote entry.png", img.size)


if __name__ == "__main__":
    main()
