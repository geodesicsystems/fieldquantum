"""Cuts, grades and sizes every photograph on the site.  python pictures.py <folder of originals> <output folder>

Every picture is a real photograph. Nothing is added or removed: each one is cropped, given the same
colour grade, and in some cases darkened in places, the way a print is burned in."""
import sys, colorsys
from pathlib import Path
from PIL import Image, ImageEnhance, ImageFilter, ImageDraw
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


LUT = {c: ImageFilter.Color3DLUT.generate(33, lambda r, g, b, c=c: grade(r, g, b, c)) for c in (.3, .42, .8)}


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


def micrograph(file, x0, y0, x1, y1):
    """A 16-bit fluorescence micrograph: the microscope's own flat-field correction, then black to white in the site's two tones."""
    import numpy as np, tifffile
    a = (tifffile.imread(SRC / file).astype('f4') - 100) / np.load(SRC / 'cells-flat-field.npy')
    lo, hi = np.percentile(a[::4, ::4], (6, 99.85))
    v = (np.clip((a - lo) / (hi - lo), 0, 1) ** .82)[y0:y1, x0:x1, None]
    return Image.fromarray((np.array([8, 9, 10]) + v * np.array([232, 232, 227])).round().astype('u1'))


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
        save(im, 'chip', [im.width, 2400, 1500], 92)
        save(im.crop((int(im.width * .16), 0, int(im.width * .16) + int(im.height * 1.12), im.height)), 'chip-tall', [1200], 92)
    if want('die'):      # the same chip, framed for a full window
        im = macro(585, 196, 1226, 597, .17, .76)
        save(im, 'die', [im.width, 1600], 92)
        im = macro(896, 214, 1172, 811, .17, .76)
        save(im, 'die-tall', [im.width, 780], 92)
    if want('coils'):    # signal lines inside an open quantum computer
        full = Image.open(SRC / 'L1001386.jpg').convert('RGB')
        save(burn(full.crop((3189, 1125, 5826, 2292)).filter(LUT[.42]), (.075, -.9, .76, 1.9), .36, .034), 'coils', [2637, 1600], 86)
        save(full.crop((3950, 1125, 4960, 2813)).filter(LUT[.42]), 'coils-tall', [1010, 780], 84)
    if want('racks'):    # a row of AI supercomputer cabinets
        im = crop('Ironwood_superpod.jpg', 0, 0, 1, 1)
        save(im, 'racks', [1600, 900], 86)
        save(im.crop((int(im.width * .3), 0, int(im.width * .3) + im.height, im.height)), 'racks-tall', [im.height], 86)
    if want('tower'):    # the wiring of a quantum computer, upright
        save(Image.open(SRC / 'L1001386.jpg').convert('RGB').crop((3930, 1165, 5110, 2958)).filter(LUT[.42]), 'tower', [1180, 820], 86)
    if want('cells'):    # actin fibres in living human cells
        save(micrograph('cells-r02c09f03p01-ch2.tiff', 0, 300, 2160, 1650), 'cells', [2160, 1300], 80)
        save(micrograph('cells-r02c09f03p01-ch2.tiff', 960, 60, 1960, 1900), 'cells-tall', [1000], 80)
    if want('drift'):    # a second field of the same kind of cells
        save(micrograph('cells-r07c10f14p01-ch2.tiff', 0, 260, 2160, 1610), 'drift', [2160, 1300], 80)
        save(micrograph('cells-r07c10f14p01-ch2.tiff', 420, 160, 1420, 2000), 'drift-tall', [1000], 80)
    if want('aisle'):    # an aisle of AI supercomputer cabinets
        im = crop('ironwood-hero.png', .4685, 0, 1, 1, .3)
        save(burn(im.point([round(255 * (i / 255) ** 1.28) for i in range(256)] * 3), (-.35, -.2, 1.05, 1.1), .5, .12), 'aisle', [1114], 86)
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
