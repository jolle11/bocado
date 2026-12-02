"""Generates public/og-image.png (1200x630) used for social previews.

Usage: python3 scripts/generate-og-image.py
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
W, H = 1200, 630
BG, GREEN, DARK, MUTED = "#e7f3ec", "#5d8851", "#1f2a22", "#627064"
SERIF = "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf"
SANS = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
SANS_REG = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"

img = Image.new("RGB", (W, H), BG)
d = ImageDraw.Draw(img)
d.ellipse((760, -120, 1380, 500), fill="#d6ead9")
d.ellipse((880, 300, 1300, 720), fill="#cfe4c4")

logo = Image.open(ROOT / "public/logo512.png").convert("RGBA").resize((120, 120))
img.paste(logo, (80, 60), logo)

d.text((80, 220), "DIARIO DE COMIDAS", font=ImageFont.truetype(SANS, 24), fill=GREEN)
title = ImageFont.truetype(SERIF, 64)
d.text((80, 262), "Registra lo que comes.", font=title, fill=DARK)
d.text((80, 342), "Compártelo con tu", font=title, fill=DARK)
d.text((80, 422), "nutricionista.", font=title, fill=GREEN)
d.text((80, 530), "Gratis · Con fotos · Sin contar calorías",
       font=ImageFont.truetype(SANS_REG, 28), fill=MUTED)

img.save(ROOT / "public/og-image.png", optimize=True)
