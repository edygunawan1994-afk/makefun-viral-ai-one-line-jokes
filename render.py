#!/usr/bin/env python3
"""Draw the 5 December 2026 world-news front page (authoring only, Pillow).

Every headline is a story reported on 5 December 2026 by Reuters, AP, BBC
News, Al Jazeera or CNN (see README.md). The picture is a broadsheet: a
masthead naming the day, one lead story, six panels across regions and
fields, and a ticker. Output: entry.png, 1024x1024.
"""
from PIL import Image, ImageDraw, ImageFont

W = H = 1024
PAPER = (247, 243, 233)
INK = (24, 24, 28)
RED = (178, 34, 34)
NAVY = (22, 44, 82)
GOLD = (196, 138, 30)
TEAL = (18, 110, 110)
GREY = (96, 96, 100)
FD = "/usr/share/fonts/truetype/dejavu/"


def font(name, size):
    return ImageFont.truetype(FD + name, size)


SERIF_B = "DejaVuSerif-Bold.ttf"
SANS_B = "DejaVuSans-Bold.ttf"
SANS = "DejaVuSans.ttf"
COND_B = "DejaVuSansCondensed-Bold.ttf"


def wrap(draw, text, fnt, width):
    words, lines, cur = text.split(), [], ""
    for w in words:
        trial = (cur + " " + w).strip()
        if draw.textlength(trial, font=fnt) <= width or not cur:
            cur = trial
        else:
            lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


def text_block(draw, xy, text, fnt, fill, width, leading=1.12):
    x, y = xy
    for line in wrap(draw, text, fnt, width):
        draw.text((x, y), line, font=fnt, fill=fill)
        y += int(fnt.size * leading)
    return y


def centered(draw, cx, y, text, fnt, fill):
    w = draw.textlength(text, font=fnt)
    draw.text((cx - w / 2, y), text, font=fnt, fill=fill)
    return y + fnt.size


def panel(draw, box, kicker, colour, headline, sub):
    x0, y0, x1, y1 = box
    draw.rectangle(box, fill=(255, 253, 247), outline=INK, width=3)
    draw.rectangle([x0, y0, x1, y0 + 30], fill=colour)
    draw.text((x0 + 12, y0 + 5), kicker, font=font(COND_B, 20), fill=(255, 255, 255))
    y = text_block(draw, (x0 + 14, y0 + 42), headline, font(SERIF_B, 29), INK, x1 - x0 - 28)
    text_block(draw, (x0 + 14, y + 4), sub, font(SANS, 18), GREY, x1 - x0 - 28)


def draw_tunnel(draw, box):
    """Lead illustration: a highway tunnel mouth with fire and smoke."""
    x0, y0, x1, y1 = box
    draw.rectangle(box, fill=(38, 42, 54))
    # mountain
    draw.polygon([(x0, y1), (x0 + 90, y0 + 18), (x1 - 90, y0 + 18), (x1, y1)], fill=(74, 82, 70))
    # tunnel arch
    cx, base = (x0 + x1) // 2, y1
    draw.pieslice([cx - 150, y0 + 6, cx + 150, y0 + 190], 180, 360, fill=(16, 16, 20))
    draw.rectangle([cx - 150, y0 + 98, cx + 150, base], fill=(16, 16, 20))
    # flames
    for i, (dx, fh, col) in enumerate([(-95, 95, (232, 116, 24)), (-45, 130, (245, 166, 35)),
                                        (5, 105, (232, 116, 24)), (55, 140, (250, 196, 60)),
                                        (100, 85, (232, 116, 24))]):
        draw.polygon([(cx + dx - 26, base), (cx + dx, base - fh), (cx + dx + 26, base)], fill=col)
    # smoke puffs
    for dx, dy, r in [(-70, 34, 30), (0, 18, 38), (72, 36, 28)]:
        draw.ellipse([cx + dx - r, y0 + dy - r // 2, cx + dx + r, y0 + dy + r // 2], fill=(150, 150, 155))
    # trapped bus silhouette
    bx, by = cx - 128, base - 52
    draw.rounded_rectangle([bx, by, bx + 92, by + 40], 8, fill=(210, 214, 220))
    for i in range(4):
        draw.rectangle([bx + 8 + i * 21, by + 7, bx + 24 + i * 21, by + 20], fill=(40, 48, 60))
    draw.ellipse([bx + 12, by + 34, bx + 28, by + 50], fill=INK)
    draw.ellipse([bx + 62, by + 34, bx + 78, by + 50], fill=INK)


def main():
    img = Image.new("RGB", (W, H), PAPER)
    d = ImageDraw.Draw(img)
    d.rectangle([10, 10, W - 10, H - 10], outline=INK, width=4)

    # Masthead
    centered(d, W // 2, 24, "THE WORLD IN ONE DAY", font(SERIF_B, 58), INK)
    d.rectangle([36, 98, W - 36, 104], fill=RED)
    centered(d, W // 2, 112, "SATURDAY 5 DECEMBER 2026", font(COND_B, 44), RED)
    centered(d, W // 2, 164, "One day of world news, on one page", font(SANS, 21), GREY)

    # Lead story
    lead = [36, 198, W - 36, 408]
    d.rectangle(lead, fill=(255, 253, 247), outline=INK, width=3)
    draw_tunnel(d, [lead[0] + 14, lead[1] + 14, lead[0] + 404, lead[3] - 14])
    tx = lead[0] + 432
    d.text((tx, lead[1] + 16), "CHINA", font=font(COND_B, 22), fill=RED)
    y = text_block(d, (tx, lead[1] + 46), "Tunnel fire kills 26 in Fujian",
                   font(SERIF_B, 44), INK, lead[2] - tx - 18)
    text_block(d, (tx, y + 8),
               "A burning lorry trapped vehicles in the Jikeng tunnel; the driver was detained.",
               font(SANS, 22), GREY, lead[2] - tx - 18)

    # Six panels, two columns
    panels = [
        ("PAKISTAN", NAVY, "Mine attack: 5 killed, workers seized",
         "Gunmen hit the Reko Diq copper-gold camp; hostages held."),
        ("UNITED STATES", RED, "Fort Hood gunman executed",
         "Nidal Hasan faced a firing squad, a first in 65 years."),
        ("THE GAMBIA", TEAL, "Voting with marbles",
         "Polls closed as President Barrow sought a third term; result due Sunday."),
        ("STRAIT OF HORMUZ", NAVY, "US F-16 down, pilot rescued",
         "A drone boat pulled the pilot from the water near Oman."),
        ("LEBANON / GAZA", TEAL, "Beirut protests; Gaza tents flood",
         "Hezbollah rallies blocked roads; storms swamped tents."),
        ("SPORT", GOLD, "England women reach World Cup",
         "3-0 over Ukraine at Wembley sealed 2027 qualification."),
    ]
    col_w, row_h, gap, top = 464, 152, 12, 420
    for i, (kicker, colour, head, sub) in enumerate(panels):
        x = 36 + (i % 2) * (col_w + gap)
        y = top + (i // 2) * (row_h + gap)
        panel(d, [x, y, x + col_w, y + row_h], kicker, colour, head, sub)

    # Ticker
    ty = top + 3 * row_h + 2 * gap + 14
    d.rectangle([36, ty, W - 36, ty + 58], fill=INK)
    centered(d, W // 2, ty + 7, "Chelsea 3-0 Liverpool  ·  Billie Holiday pardoned posthumously",
             font(COND_B, 25), (255, 255, 255))
    centered(d, W // 2, ty + 33, "Mike Waltz named White House press secretary  ·  Hadjar on pole in Abu Dhabi",
             font(COND_B, 23), (255, 214, 120))
    centered(d, W // 2, ty + 66, "Reported 5 Dec 2026 by Reuters, AP, BBC News, Al Jazeera and CNN",
             font(SANS, 18), GREY)

    img.save("entry.png", optimize=True)
    print("wrote entry.png", img.size)


if __name__ == "__main__":
    main()
