#!/usr/bin/env python3
"""Generate Palantir-style minimalist monochrome brand assets for EigenField.

Outputs:
  - docs/media/eigenfield-mark.svg
  - apps/web-simulator/public/favicon.svg
  - docs/media/eigenfield-logo-512.png
  - docs/media/eigenfield-hero-banner.png
"""

from __future__ import annotations

import math
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[1]
MEDIA_DIR = ROOT / "docs" / "media"
PUBLIC_DIR = ROOT / "apps" / "web-simulator" / "public"
FONTS_DIR = Path(r"C:\Windows\Fonts")

SVG_MARK = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" fill="none">
  <defs>
    <linearGradient id="bg" x1="16" y1="8" x2="112" y2="120" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#141820"/>
      <stop offset="55%" stop-color="#0A0C10"/>
      <stop offset="100%" stop-color="#050608"/>
    </linearGradient>
    <linearGradient id="rim" x1="64" y1="4" x2="64" y2="124" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.34"/>
      <stop offset="35%" stop-color="#FFFFFF" stop-opacity="0.10"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0.04"/>
    </linearGradient>
    <linearGradient id="metal" x1="28" y1="24" x2="100" y2="104" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#FFFFFF"/>
      <stop offset="60%" stop-color="#D7DEE8"/>
      <stop offset="100%" stop-color="#9BA5B4"/>
    </linearGradient>
    <filter id="softShadow" x="-15%" y="-15%" width="130%" height="130%">
      <feDropShadow dx="0" dy="3" stdDeviation="3.5" flood-color="#000000" flood-opacity="0.65"/>
    </filter>
  </defs>
  <rect x="4" y="4" width="120" height="120" rx="26" fill="url(#bg)"/>
  <rect x="4.75" y="4.75" width="118.5" height="118.5" rx="25.25" stroke="url(#rim)" stroke-width="1.5"/>
  <!-- Outer calibrated Vernier aperture -->
  <circle cx="64" cy="64" r="42" stroke="#FFFFFF" stroke-opacity="0.18" stroke-width="1.1"/>
  <path d="M64 17V23M64 105V111M17 64H23M105 64H111" stroke="#FFFFFF" stroke-opacity="0.45" stroke-width="1.4" stroke-linecap="round"/>
  <!-- Diagonal nodal axis (u = v symmetry of Chladni W(2,3)) -->
  <g filter="url(#softShadow)">
    <path d="M34 34L94 94M94 34L34 94" stroke="url(#metal)" stroke-width="1.6" stroke-opacity="0.38" stroke-linecap="round"/>
    <!-- Precision geometric Chladni (2,3) nodal diamond & dual arcs -->
    <circle cx="64" cy="64" r="28" stroke="url(#metal)" stroke-width="2.4"/>
    <path d="M40 50C51 58 77 58 88 50" stroke="url(#metal)" stroke-width="2.1" stroke-linecap="round"/>
    <path d="M40 78C51 70 77 70 88 78" stroke="url(#metal)" stroke-width="2.1" stroke-linecap="round"/>
    <!-- Twin multipole emitters -->
    <circle cx="46" cy="64" r="3.4" fill="#F4F7FB"/>
    <circle cx="82" cy="64" r="3.4" stroke="#F4F7FB" stroke-width="2.0" fill="#090B0F"/>
    <!-- Center origin pin -->
    <circle cx="64" cy="64" r="2.2" fill="#FFFFFF"/>
  </g>
</svg>
"""


def chladni_23_field(size: int) -> np.ndarray:
    """Exact Tuan et al. (2,3) mode |W(2,3; u, v)| on [0, 1]^2."""
    g = np.linspace(0.0, 1.0, size, dtype=np.float64)
    u, v = np.meshgrid(g, g)
    w = np.cos(2.0 * math.pi * u) * np.cos(3.0 * math.pi * v) - np.cos(3.0 * math.pi * u) * np.cos(2.0 * math.pi * v)
    return w


def render_logo(size: int = 512) -> Image.Image:
    rng = np.random.default_rng(20261124)
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))

    # Matte obsidian rounded plate with directional studio lighting + brushed micro-grain
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float64)
    nx = (xx - size * 0.5) / (size * 0.5)
    ny = (yy - size * 0.5) / (size * 0.5)

    # Top-left directional studio key light on anodized graphite
    light = np.exp(-((nx + 0.35) ** 2 + (ny + 0.45) ** 2) * 1.15)
    base = 7.0 + 17.0 * light
    # Subtle horizontal brushed metal texture + fine sensor grain
    brushed = rng.normal(0.0, 0.9, (size, 1)) * 0.65 + rng.normal(0.0, 1.1, (size, size))
    r = np.clip(base + brushed, 4, 34).astype(np.uint8)
    g = np.clip(base * 1.08 + brushed, 5, 38).astype(np.uint8)
    b = np.clip(base * 1.24 + brushed, 7, 46).astype(np.uint8)
    tile_rgb = np.stack([r, g, b, np.full((size, size), 255, dtype=np.uint8)], axis=-1)
    tile_img = Image.fromarray(tile_rgb, mode="RGBA")

    # Rounded square mask with grounded ambient drop shadow
    pad = int(size * 0.055)
    radius = int(size * 0.21)
    mask = Image.new("L", (size, size), 0)
    mdraw = ImageDraw.Draw(mask)
    mdraw.rounded_rectangle([pad, pad, size - pad, size - pad], radius=radius, fill=255)

    shadow_mask = Image.new("L", (size, size), 0)
    sdraw = ImageDraw.Draw(shadow_mask)
    sdraw.rounded_rectangle([pad, pad + 8, size - pad, size - pad + 8], radius=radius, fill=190)
    shadow_mask = shadow_mask.filter(ImageFilter.GaussianBlur(radius=14))
    shadow = Image.new("RGBA", (size, size), (0, 0, 0, 255))
    shadow.putalpha(shadow_mask)
    canvas.alpha_composite(shadow)

    clipped = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    clipped.paste(tile_img, (0, 0), mask)
    canvas.alpha_composite(clipped)

    # Exact mathematical (2,3) Chladni nodal contour embedded inside an architectural circular aperture
    ap_size = int(size * 0.60)
    w = chladni_23_field(ap_size)
    # Distance to nodal contour (W = 0) normalized by local gradient magnitude -> uniform anti-aliased stroke!
    gy, gx = np.gradient(w)
    grad_mag = np.hypot(gx, gy) + 1e-6
    dist_px = np.abs(w) / grad_mag
    stroke_w = size * 0.0052
    line_alpha = np.exp(-((dist_px / stroke_w) ** 2))
    # Soft engraved shadow offset slightly downward
    ay, ax = np.mgrid[0:ap_size, 0:ap_size].astype(np.float64)
    ar = np.hypot((ax - ap_size * 0.5) / (ap_size * 0.5), (ay - ap_size * 0.5) / (ap_size * 0.5))
    ap_fade = np.clip((0.97 - ar) / 0.06, 0.0, 1.0)
    # Subtle silver metallic sheen across the nodal curves
    sheen = 0.78 + 0.22 * (1.0 - (ax + ay) / (2.0 * ap_size))

    alpha_ch = np.clip(line_alpha * ap_fade * 242.0, 0, 255).astype(np.uint8)
    cr = np.clip(236.0 * sheen, 0, 255).astype(np.uint8)
    cg = np.clip(241.0 * sheen, 0, 255).astype(np.uint8)
    cb = np.clip(248.0 * sheen, 0, 255).astype(np.uint8)

    chladni_img = Image.fromarray(np.stack([cr, cg, cb, alpha_ch], axis=-1), mode="RGBA")
    chladni_shadow = Image.fromarray(
        np.stack([np.zeros_like(cr), np.zeros_like(cr), np.zeros_like(cr), (alpha_ch * 0.75).astype(np.uint8)], axis=-1),
        mode="RGBA",
    ).filter(ImageFilter.GaussianBlur(radius=4))

    ox = (size - ap_size) // 2
    oy = (size - ap_size) // 2
    canvas.alpha_composite(chladni_shadow, (ox, oy + 5))
    canvas.alpha_composite(chladni_img, (ox, oy))

    # Crisp geometric aperture ring, Vernier cardinal ticks, twin multipole pins, and machined rim
    overlay = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    cx = cy = size // 2
    r_outer = int(size * 0.345)
    r_inner = int(size * 0.302)

    # Outer specular bevel ring
    draw.ellipse([cx - r_outer, cy - r_outer, cx + r_outer, cy + r_outer], outline=(255, 255, 255, 48), width=2)
    draw.ellipse([cx - r_inner, cy - r_inner, cx + r_inner, cy + r_inner], outline=(240, 245, 252, 225), width=4)

    # 36 calibrated Vernier ticks (Palantir instrument aesthetic)
    for k in range(36):
        ang = (2.0 * math.pi * k) / 36.0
        major = k % 9 == 0
        t0 = r_outer + 2
        t1 = r_outer + (16 if major else 7)
        alpha = 185 if major else 65
        width = 3 if major else 1
        draw.line(
            [cx + t0 * math.cos(ang), cy + t0 * math.sin(ang), cx + t1 * math.cos(ang), cy + t1 * math.sin(ang)],
            fill=(242, 246, 252, alpha),
            width=width,
        )

    # Twin multipole nodes (+q solid titanium, -q hollow precision ring) on horizontal bench axis
    dx = int(size * 0.145)
    pr = int(size * 0.022)
    draw.ellipse([cx - dx - pr, cy - pr, cx - dx + pr, cy + pr], fill=(246, 249, 255, 255))
    draw.ellipse([cx + dx - pr, cy - pr, cx + dx + pr, cy + pr], fill=(10, 12, 16, 255), outline=(246, 249, 255, 240), width=4)

    # Machined top-edge specular hairline around rounded plate
    draw.rounded_rectangle([pad, pad, size - pad, size - pad], radius=radius, outline=(255, 255, 255, 36), width=2)
    draw.arc([pad, pad, pad + radius * 2, pad + radius * 2], 180, 270, fill=(255, 255, 255, 95), width=2)
    draw.line([pad + radius, pad, size - pad - radius, pad], fill=(255, 255, 255, 95), width=2)
    draw.arc([size - pad - radius * 2, pad, size - pad, pad + radius * 2], 270, 360, fill=(255, 255, 255, 95), width=2)

    canvas.alpha_composite(overlay)
    return canvas


def load_font(name: str, size: int) -> ImageFont.FreeTypeFont:
    path = FONTS_DIR / name
    if path.exists():
        return ImageFont.truetype(str(path), size)
    return ImageFont.load_default()


def render_hero_banner(logo: Image.Image) -> Image.Image:
    W, H = 2000, 680
    rng = np.random.default_rng(20261206)

    yy, xx = np.mgrid[0:H, 0:W].astype(np.float64)
    nx = (xx - W * 0.32) / (W * 0.65)
    ny = (yy - H * 0.18) / (H * 0.85)
    key = np.exp(-(nx * nx + ny * ny) * 1.45)

    # Deep matte obsidian backdrop with ultra-subtle brushed metallic texture
    base = 6.0 + 13.0 * key
    grain = rng.normal(0.0, 0.9, (H, W)) + rng.normal(0.0, 0.5, (H, 1))
    r = np.clip(base + grain, 4, 28).astype(np.uint8)
    g = np.clip(base * 1.07 + grain, 5, 31).astype(np.uint8)
    b = np.clip(base * 1.20 + grain, 6, 36).astype(np.uint8)
    img = Image.fromarray(np.stack([r, g, b, np.full((H, W), 255, dtype=np.uint8)], axis=-1), mode="RGBA")

    # Subtle micro-dot metrology grid (low-contrast, Palantir technical precision)
    grid = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gdraw = ImageDraw.Draw(grid)
    step = 40
    for gx in range(step, W, step):
        for gy in range(step, H, step):
            # Vignette fade near edges
            fade = max(0.0, 1.0 - (((gx - W * 0.5) / (W * 0.55)) ** 2 + ((gy - H * 0.5) / (H * 0.62)) ** 2))
            a = int(26 * fade)
            if a > 3:
                gdraw.rectangle([gx, gy, gx + 1, gy + 1], fill=(220, 232, 248, a))
    img.alpha_composite(grid)

    # Ghosted mathematical (2,3) standing-wave field bleeding cleanly off the right wing
    wing_size = 620
    w_field = chladni_23_field(wing_size)
    gy_w, gx_w = np.gradient(w_field)
    dist_w = np.abs(w_field) / (np.hypot(gx_w, gy_w) + 1e-6)
    line_w = np.exp(-((dist_w / 2.2) ** 2))
    wy, wx = np.mgrid[0:wing_size, 0:wing_size].astype(np.float64)
    rad = np.hypot((wx - wing_size * 0.5) / (wing_size * 0.48), (wy - wing_size * 0.5) / (wing_size * 0.48))
    radial_fade = np.clip(1.0 - rad * rad, 0.0, 1.0)
    # Left-side fade so typography never collides with the standing-wave pattern
    left_fade = np.clip((wx - wing_size * 0.12) / (wing_size * 0.35), 0.0, 1.0)
    wing_a = np.clip(line_w * radial_fade * left_fade * 52.0, 0, 255).astype(np.uint8)
    wing_rgba = np.stack(
        [
            np.full_like(wing_a, 224),
            np.full_like(wing_a, 234),
            np.full_like(wing_a, 248),
            wing_a,
        ],
        axis=-1,
    )
    img.alpha_composite(Image.fromarray(wing_rgba, mode="RGBA"), (W - wing_size + 72, (H - wing_size) // 2))

    # Elevated machined emblem on left
    mark_sz = 276
    mark = logo.resize((mark_sz, mark_sz), Image.Resampling.LANCZOS)
    img.alpha_composite(mark, (124, (H - mark_sz) // 2))

    # Palantir-style architectural typography
    draw = ImageDraw.Draw(img)
    x_text = 452
    f_wordmark = load_font("segoeuil.ttf", 102)
    f_sub = load_font("segoeui.ttf", 32)
    f_meta = load_font("consola.ttf", 21)

    # Tracked wordmark: E I G E N F I E L D with subtle grounded shadow
    word = "EIGENFIELD"
    cur_x = x_text
    y_word = 200
    for ch in word:
        draw.text((cur_x, y_word + 3), ch, font=f_wordmark, fill=(0, 0, 0, 165))
        draw.text((cur_x, y_word), ch, font=f_wordmark, fill=(244, 247, 251, 255))
        bbox = draw.textbbox((cur_x, y_word), ch, font=f_wordmark)
        cur_x = bbox[2] + 15

    # Razor hairline divider
    draw.line([x_text, 344, x_text + 880, 344], fill=(255, 255, 255, 40), width=1)
    draw.line([x_text, 344, x_text + 144, 344], fill=(244, 247, 251, 225), width=2)

    # Subtitle
    draw.text(
        (x_text, 372),
        "Tabletop Field, Wave & Cymatics Workbench for Snap SPECS",
        font=f_sub,
        fill=(196, 206, 220, 255),
    )

    # Quiet technical spec strip (monochrome instrument precision)
    draw.text(
        (x_text, 444),
        "240 mm Al Plate  /  494.5 Hz (2,3)  /  RK4 + Helmholtz  /  LEAF 5/5  /  Vitest 80/80",
        font=f_meta,
        fill=(136, 148, 166, 255),
    )

    # Crisp outer frame hairline
    draw.rectangle([16, 16, W - 17, H - 17], outline=(255, 255, 255, 26), width=1)
    draw.line([16, 16, W - 17, 16], fill=(255, 255, 255, 58), width=1)

    return img.convert("RGB")


def main() -> None:
    MEDIA_DIR.mkdir(parents=True, exist_ok=True)
    PUBLIC_DIR.mkdir(parents=True, exist_ok=True)

    (MEDIA_DIR / "eigenfield-mark.svg").write_text(SVG_MARK.strip() + "\n", encoding="utf-8", newline="\n")
    (PUBLIC_DIR / "favicon.svg").write_text(SVG_MARK.strip() + "\n", encoding="utf-8", newline="\n")

    logo = render_logo(512)
    logo.save(MEDIA_DIR / "eigenfield-logo-512.png", optimize=True)
    logo.resize((192, 192), Image.Resampling.LANCZOS).save(PUBLIC_DIR / "apple-touch-icon.png", optimize=True)

    banner = render_hero_banner(logo)
    banner.save(MEDIA_DIR / "eigenfield-hero-banner.png", optimize=True)

    print("BRAND_ASSETS_OK:", MEDIA_DIR / "eigenfield-logo-512.png", MEDIA_DIR / "eigenfield-hero-banner.png")


if __name__ == "__main__":
    main()
