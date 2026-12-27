"""Cuts, grades and sizes every photograph on the site.  python pictures.py <folder of originals> <output folder>

Every picture is a real photograph. Nothing is added or removed: each one is cropped, given the same
colour grade, and in some cases darkened in places, the way a print is burned in."""
import sys, io, colorsys
from pathlib import Path
from PIL import Image, ImageChops, ImageCms, ImageEnhance, ImageFilter, ImageDraw
Image.MAX_IMAGE_PIXELS = None
SRC, OUT = Path(sys.argv[1]), Path(sys.argv[2])


def grade(r, g, b, cool=.42):
    """One grade for all photographs: brass stays warm, reds move towards brass, blues and greens go quiet, blacks go deep."""
    h, l, s = colorsys.rgb_to_hls(r, g, b)
    d = h * 360
    if d < 20 or d > 330:                      # reds, to a burnt orange
        h, s = 14 / 360, s * .82
    elif d < 62:                               # brass, copper, skin
        s *= .92
    elif d < 170:                              # greens
        s *= cool * .7
    else:                                      # blues and violets
        s *= cool
    r, g, b = colorsys.hls_to_rgb(h, l, s)
    out = []
    for v, lift in ((r, .0), (g, .002), (b, .006)):
        v = max(0, (v - .018) / .982)
        v = v ** 1.12                          # a stop darker in the middle
        v = v + .10 * (v * v * (3 - 2 * v) - v) * 2   # contrast
        v = v if v < .72 else .72 + (v - .72) * .80   # hold the windows back
        out.append(min(1, max(0, v + lift)))
    return tuple(out)


LUT = {c: ImageFilter.Color3DLUT.generate(33, lambda r, g, b, c=c: grade(r, g, b, c)) for c in (.3, .42, .6, .8)}


def burn(im, box, dark, soft):
    """Darkens everything outside a soft ellipse. box is the ellipse as fractions of the frame."""
    w, h = im.size
    s = 8
    m = Image.new('L', (w // s, h // s), int(255 * dark))
    ImageDraw.Draw(m).ellipse([box[0] * w / s, box[1] * h / s, box[2] * w / s, box[3] * h / s], fill=255)
    m = m.filter(ImageFilter.GaussianBlur(soft * w / s)).resize((w, h), Image.BICUBIC)
    return Image.composite(im, Image.new('RGB', im.size, (4, 5, 6)), m)


def shade(im, cx, cy, rx, ry, dark, soft=.012):
    """Burns in one small soft patch."""
    w, h = im.size
    m = Image.new('L', (w // 8, h // 8), 255)
    ImageDraw.Draw(m).ellipse([(cx - rx) * w / 8, (cy - ry) * h / 8, (cx + rx) * w / 8, (cy + ry) * h / 8], fill=int(255 * dark))
    m = m.filter(ImageFilter.GaussianBlur(soft * w / 8)).resize((w, h), Image.BICUBIC)
    return Image.composite(im, Image.new('RGB', im.size, (4, 5, 6)), m)


def save(im, name, widths, q=80):
    for w in widths:
        x = im if w >= im.width else im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        if w < im.width:
            x = x.filter(ImageFilter.UnsharpMask(.6, 55, 1))
        x.save(OUT / f'{name}-{x.width}.webp', quality=q, method=6)
        print(name, x.size, (OUT / f'{name}-{x.width}.webp').stat().st_size // 1024, 'KB')


def crop(file, x0, y0, x1, y1, cool=.42):
    im = Image.open(SRC / file).convert('RGB')
    w, h = im.size
    return im.crop((round(x0 * w), round(y0 * h), round(x1 * w), round(y1 * h))).filter(LUT[cool])


def macro(x0, y0, x1, y1, black=.24, span=.69):
    """The macro photograph of the chip, printed darker and with more contrast than the rest. Coordinates on a 1960 px wide print."""
    im = Image.open(SRC / 'GoogleQuantumAI_WillowChip_Closeup04.jpg').convert('RGB')
    k = im.width / 1960
    curve = []
    for i in range(256):
        v = min(1, max(0, (i / 255 - black) / span)) ** 1.55
        curve.append(round(245 * min(1, v + .35 * (v * v * (3 - 2 * v) - v))))
    return ImageEnhance.Color(im.crop([round(v * k) for v in (x0, y0, x1, y1)]).point(curve * 3)).enhance(.42)


def dim(im):
    """A quantum computer that was photographed at a trade fair: the lit ceiling, and the hall mirrored in the edges of its vessel, are burned in.
    Coordinates on a print 2000 px wide."""
    k = im.width / 2000 / 8
    m = Image.new('L', (im.width // 8, im.height // 8), 255)
    d = ImageDraw.Draw(m)
    for poly in ([(0, 0), (668, 0), (668, 372), (0, 372)], [(1448, 0), (2000, 0), (2000, 372), (1448, 372)]):
        d.polygon([(x * k, y * k) for x, y in poly], fill=26)
    for poly in ([(662, 0), (733, 0), (726, 1334), (664, 1334)], [(1384, 0), (1452, 0), (1448, 1334), (1404, 1334)], [(0, 0), (66, 0), (66, 1334), (0, 1334)], [(1912, 0), (2000, 0), (2000, 1334), (1912, 1334)], [(700, 1190), (1420, 1190), (1420, 1334), (700, 1334)]):
        d.polygon([(x * k, y * k) for x, y in poly], fill=52)
    m = m.filter(ImageFilter.GaussianBlur(6.5 * k)).resize(im.size, Image.BICUBIC)
    im = im.point([round(255 * (i / 255) ** 1.25 * (1 if i < 200 else 1 - .24 * (i - 200) / 55)) for i in range(256)] * 3)
    return Image.composite(im, Image.new('RGB', im.size, (6, 10, 18)), m)


def rim(im):
    """The name of a supplier on the rim of a processor's tray is burned in."""
    m = Image.new('L', im.size, 255)
    ImageDraw.Draw(m).polygon([(1085, 352), (1690, 482), (1690, 540), (1085, 420)], fill=30)
    return Image.composite(im, Image.new('RGB', im.size, (24, 25, 27)), m.filter(ImageFilter.GaussianBlur(5)))


def srgb(file):
    """Opens a photograph that was saved with the colour profile of a screen, and turns it into plain sRGB."""
    im = Image.open(SRC / file)
    p = im.info.get('icc_profile')
    return ImageCms.profileToProfile(im, ImageCms.ImageCmsProfile(io.BytesIO(p)), ImageCms.createProfile('sRGB'), outputMode='RGB') if p else im.convert('RGB')


def names(im):
    """The names of suppliers on the machine of a robotic laboratory are burned in: a strip behind glass, and the labels of three motors."""
    m = Image.new('L', im.size, 255)
    d = ImageDraw.Draw(m)
    d.rectangle((1066, 280, 1690, 350), fill=26)
    for box in ((2474, 272, 2546, 316), (2468, 494, 2536, 514), (1996, 312, 2062, 338)):
        d.rectangle(box, fill=12)
    return Image.composite(im, Image.new('RGB', im.size, (9, 12, 20)), m.filter(ImageFilter.GaussianBlur(5)))


WIDE = [2200, 1300]      # the widths of a picture that opens a page

if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    only = set(sys.argv[3:])
    want = lambda n: not only or n in only
    if want('lab'):      # the whole machine in its laboratory
        im = burn(crop('Q_Lab_tour_Still006_1.jpg', 0, 0, 1, 1), (.20, -.25, .76, 1.12), .34, .085)
        # two patches the photographer had blurred, a note on a rack, and the name of a supplier
        for patch in ((.5785, .7185, .034, .029, .10), (.516, .826, .027, .05, .16), (.1466, .2482, .021, .037, .20, .004), (.2005, .1815, .025, .020, .12, .004)):
            im = shade(im, *patch)
        save(im, 'lab', [3840, 2560, 1600], 84)
        save(im.crop((1190, 0, 2510, 2160)), 'lab-tall', [1320, 860], 82)
    if want('chip'):     # the edge of a quantum chip under a macro lens
        im = macro(925, 350, 1740, 599.5)
        save(im.crop((int(im.width * .08), 0, im.width, im.height)), 'chip', [im.width - int(im.width * .08), 2400, 1500], 92)     # without the chip beside it
        save(im.crop((int(im.width * .16), 0, int(im.width * .16) + int(im.height * 1.12), im.height)), 'chip-tall', [1200], 92)
    if want('gold'):     # the lower stages of a quantum computer against black. The wide cut ends in the machine; for phones the black is carried on below, so that it hangs free
        im = ImageEnhance.Color(Image.open(SRC / 'quantum-computers-and-accelerated-discovery_40645906341_o.jpg').convert('RGB').filter(LUT[.42])).enhance(.86)
        im = im.point([max(0, round((i - 12) * 255 / 243)) for i in range(256)] * 3)      # the last glow of the backdrop goes, or its edge would show
        im.paste((0, 0, 0), (3335, 3150, 3384, 3360))                                      # one stray reflection beside the machine
        dusk = Image.new('L', (1, im.height), 255)        # the top comes out of the dark, so that no edge cuts the machine off
        for y in range(460):
            dusk.putpixel((0, y), round(255 * (v := y / 460) * v * (3 - 2 * v)))
        im = Image.composite(im, Image.new('RGB', im.size), dusk.resize(im.size))
        wide, tall = Image.new('RGB', (4000, 2667)), Image.new('RGB', (3300, 4125))
        wide.paste(im, (-1671, 0))
        tall.paste(im, (-2040, 0))
        # black becomes the navy of the page already here, so that not even a hairline shows where the window begins
        save(ImageChops.lighter(wide, Image.new('RGB', wide.size, '#0b1527')), 'gold', WIDE, 88)
        save(ImageChops.lighter(tall, Image.new('RGB', tall.size, '#0b1527')), 'gold-tall', [1320, 780], 86)
    if want('coils'):    # signal lines inside an open quantum computer
        full = Image.open(SRC / 'L1001386.jpg').convert('RGB')
        save(burn(full.crop((3200, 1125, 4950, 2292)).filter(LUT[.42]), (.107, -.9, 1.14, 1.9), .36, .05), 'coils', [1750, 1200], 86)
        save(full.crop((3950, 1125, 4960, 2813)).filter(LUT[.42]), 'coils-tall', [1010, 780], 84)
    if want('racks'):    # a row of AI supercomputer cabinets
        im = crop('Ironwood_superpod.jpg', 0, 0, 1, 1)
        save(im, 'racks', [1600, 900], 86)
        save(im.crop((int(im.width * .3), 0, int(im.width * .3) + im.height, im.height)), 'racks-tall', [im.height], 86)
    # The openings of Products, News, Contact, Careers, Qira and QASM Cloud. Every page opens on the same window, 3:2, and 4:5 on
    # a phone. at: the cut for the window. phone: left edge and width of the cut for phones, in the same pixels; its height is the whole of the window's
    def opening(name, file, at, phone, g=1, sat=1, cool=.42, q=86, after=lambda im: im):
        full = after(Image.open(SRC / file).convert('RGB').point([round(255 * (i / 255) ** g) for i in range(256)] * 3).filter(LUT[cool]))
        full = ImageEnhance.Color(full).enhance(sat)
        im = full.crop(at)
        save(im, name, [min(im.width, WIDE[0]), WIDE[1]], q)
        x, w = phone
        im = full.crop((x, max(0, at[3] - round(w * 1.25)), x + w, max(0, at[3] - round(w * 1.25)) + round(w * 1.25)))
        save(im if w <= 1320 else im.resize((1320, 1650), Image.LANCZOS), name + '-tall', [min(w, 1320), 780], q)
    if want('skyline'):      # News: Beijing at night
        full = Image.open(SRC / 'beijing-night.jpg').convert('RGB').filter(LUT[.8])
        save(full.crop((598, 151, 5383, 3341)), 'skyline', [2200, 1300])
        save(full.crop((2512, 202, 4904, 3192)), 'skyline-tall', [1320, 780])
    if want('works'):        # Industries: a power station on the river in Shanghai, at night
        full = srgb('shanghai-works.jpg').filter(LUT[.6])
        save(full.crop((1150, 620, 5950, 3820)), 'works', WIDE)
        save(full.crop((2660, 420, 5380, 3820)), 'works-tall', [1320, 780])
    if want('robot'):        # Products: a laboratory in which a robot does the chemistry. The file has a white frame, which is cut off
        full = names(srgb('ai-powered-autonomous-labs-are-accelerating-discovery_50263104466_o.jpg')).point([round(255 * (i / 255) ** .94) for i in range(256)] * 3).filter(LUT[.6])
        save(full.crop((540, 60, 2940, 1660)), 'robot', WIDE, 86)
        save(full.crop((960, 60, 2240, 1660)), 'robot-tall', [1280, 780], 86)
    if want('core'):         # Qira: a processor in its tray
        opening('core', 'p10.jpg', (180, 90, 2430, 1590), (800, 1130), 1.35, after=rim)
    if want('cables'):       # QASM Cloud: the lines that lead into a quantum computer
        opening('cables', 'Q_Lab_tour_Still006_1.jpg', (640, 170, 2470, 1390), (1180, 1150),
                after=lambda im: shade(shade(im, .1466, .2482, .021, .037, .20, .004), .2005, .1815, .025, .020, .12, .004))
    if want('leads'):        # Careers: the foot of the machine that Company shows
        opening('leads', 'L1001386.jpg', (3760, 2347, 5310, 3380), (3900, 1080),
                after=lambda im: shade(im, .6440, .6170, .0095, .040, .05, .0022))   # a finger of the man beside the machine reaches into the corner
    if want('vessel'):       # Contact: a whole quantum computer in its vessel
        opening('vessel', 'one.jpg', (1715, 1500, 6215, 4500), (3000, 2240), after=dim)
    if want('wire'):     # home, company text, part 1: the plates and signal lines of a quantum computer
        im = Image.open(SRC / 'QuantumComputer.png').convert('RGB').crop((95, 60, 915, 1481)).filter(LUT[.42])
        save(im, 'wire', [820, 560], 88)
    if want('board'):    # part 2: AI chips on their board, hanging in the machine
        im = Image.open(SRC / 'ironwood-hero.png').convert('RGB').crop((60, 0, 760, 1130)).filter(LUT[.42])
        save(ImageEnhance.Color(ImageEnhance.Brightness(im).enhance(.84)).enhance(.82), 'board', [700], 88)
    if want('row'):      # part 3: a row of AI supercomputer cabinets
        im = Image.open(SRC / 'ironwood-hero.png').convert('RGB').crop((1010, 0, 1743, 1182)).filter(LUT[.42])
        foot = Image.new('L', (1, im.height))        # the pale floor is burned in, from full light at three fifths of the height to half at the foot
        for y in range(im.height):
            foot.putpixel((0, y), round(255 * (1 - .5 * max(0, (y / im.height - .6) / .4))))
        save(Image.composite(im, Image.new('RGB', im.size, (4, 5, 6)), foot.resize(im.size)), 'row', [733], 88)
    # the article on quantum, AI and HPC opens with the same three subjects across the whole page. Each part is cut wide enough to stay sharp there
    if want('plates'):   # quantum
        save(Image.open(SRC / 'L1001386.jpg').convert('RGB').crop((3930, 1165, 5290, 2740)).filter(LUT[.42]), 'plates', [1360, 800], 86)
    if want('chips'):    # AI
        im = Image.open(SRC / 'ironwood-hero.png').convert('RGB').crop((0, 0, 950, 1182)).filter(LUT[.42])
        save(ImageEnhance.Color(ImageEnhance.Brightness(im).enhance(.84)).enhance(.82), 'chips', [950], 88)
    if want('hall'):     # HPC, with the pale floor burned in as above
        im = Image.open(SRC / 'ironwood-hero.png').convert('RGB').crop((984, 0, 2090, 1182)).filter(LUT[.42])
        foot = Image.new('L', (1, im.height))
        for y in range(im.height):
            foot.putpixel((0, y), round(255 * (1 - .56 * max(0, (y / im.height - .52) / .48))))
        save(Image.composite(im, Image.new('RGB', im.size, (4, 5, 6)), foot.resize(im.size)), 'hall', [1106], 86)
    if want('signal'):   # the open quantum computer once more, lying: its plates, and the electronics behind it
        im = Image.open(SRC / 'L1001386.jpg').convert('RGB').crop((3930, 1165, 5826, 2350)).filter(LUT[.42])
        save(burn(im, (-.4, -.4, .86, 1.4), .5, .11), 'signal', [1896, 1200], 86)
