from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import math
import colorsys
import re

root = Path(__file__).resolve().parents[1]
theme = (root / "src/theme.css").read_text(encoding="utf-8")
def token(name):
    value = re.search(r"--" + name + r":\s*([^;]+)", theme).group(1)
    if value.startswith("#"):
        return value
    h, s, l = map(float, re.findall(r"[0-9.]+", value))
    return tuple(round(c * 255) for c in colorsys.hls_to_rgb(h / 360, l / 100, s / 100))
stage, ink, brass, line = [token(x) for x in ("stage", "stage-ink", "stage-strong", "stage-line")]
image = Image.new("RGB", (1200, 630), stage)
draw = ImageDraw.Draw(image)
def font(size, bold=False):
    fonts = Path("C:/Windows/Fonts")
    path = fonts / ("segoeuib.ttf" if bold else "segoeui.ttf")
    try:
        return ImageFont.truetype(str(path), size)
    except OSError:
        return ImageFont.truetype("DejaVuSans.ttf", size)
# Match the continuous S and tuning point in public/favicon.svg.
def logo_xy(p):
    return (76 + p[0] * 1.5, 74 + p[1] * 1.5)
points = [(32, 12)]
for a, b, c in [((28,9),(20,9),(16,13)),((10,19),(15,23),(24,25)),((34,28),(37,33),(31,38)),((27,41),(19,41),(14,37))]:
    start = points[-1]
    for i in range(1, 17):
        t = i / 16
        points.append(tuple((1-t)**3*start[j] + 3*(1-t)**2*t*a[j] + 3*(1-t)*t*t*b[j] + t**3*c[j] for j in (0,1)))
draw.line([logo_xy(p) for p in points], fill=ink, width=6, joint="curve")
for p in (points[0], points[-1]):
    x,y=logo_xy(p)
    draw.ellipse((x-3,y-3,x+3,y+3),fill=ink)
x,y=logo_xy((36,10))
draw.ellipse((x-4,y-4,x+4,y+4),fill=brass)
draw.text((76, 206), "Swaram Labs", font=font(88,True), fill=ink)
draw.text((80, 327), "Repertoire, riyaz and your Guru", font=font(35), fill=ink)
draw.text((80, 405), "Listen. Practise. Improve.", font=font(26), fill=ink)
cx,cy=940,318
for i in range(48):
    a = i*math.pi/24-math.pi/2
    inner=150 if i%4==0 else 160
    draw.line((cx+inner*math.cos(a),cy+inner*math.sin(a),cx+172*math.cos(a),cy+172*math.sin(a)),fill=brass if i%4==0 else line,width=3)
draw.ellipse((cx-140,cy-140,cx+140,cy+140),outline=line,width=3)
draw.ellipse((cx-116,cy-116,cx+116,cy+116),outline=line,width=2)
draw.text((cx,cy-32),"Sa",font=font(78,True),fill=ink,anchor="mm")
draw.text((cx,cy+54),"YOUR PITCH",font=font(18),fill=brass,anchor="mm")
out=root/"public/og.png"
image.save(out,optimize=True)
print(f"Generated {out.name}: {out.stat().st_size} bytes")
