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
# Match the two geometric swar contours and central tonic in public/favicon.svg.
logo = Image.new("RGB", (288,288), stage)
logo_draw = ImageDraw.Draw(logo)
def logo_xy(p):
    return (p[0] * 6, p[1] * 6)

def contour(start, segments):
    points = [start]
    for segment in segments:
        if len(segment) == 1:
            points.append(segment[0])
            continue
        a, b, c = segment
        origin = points[-1]
        for i in range(1, 17):
            t = i / 16
            points.append(tuple((1-t)**3*origin[j] + 3*(1-t)**2*t*a[j] + 3*(1-t)*t*t*b[j] + t**3*c[j] for j in (0,1)))
    logo_draw.line([logo_xy(p) for p in points], fill=ink, width=26, joint="curve")
    for p in (points[0], points[-1]):
        x,y=logo_xy(p)
        logo_draw.ellipse((x-13.2,y-13.2,x+13.2,y+13.2),fill=ink)

contour((35,11), [((21,11),), ((15,11),(12,14),(12,19)), ((12,22),(14,24),(17,24))])
contour((31,24), [((34,24),(36,26),(36,29)), ((36,34),(33,37),(27,37)), ((13,37),)])
x,y=logo_xy((24,24))
logo_draw.ellipse((x-19.8,y-19.8,x+19.8,y+19.8),fill=brass)
image.paste(logo.resize((72,72), Image.Resampling.LANCZOS), (76,74))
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
