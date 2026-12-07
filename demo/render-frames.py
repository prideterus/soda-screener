#!/usr/bin/env python3
"""Render Soda Screener demo-video frames (1920x1080) with PIL.
Uses REAL CoinMarketCap values from evidence/*.json (keyless listings-100 +
global-metrics). Draws the same dark/orange theme as the real app.
Frames go to demo/frames/*.png
"""
import json, glob, os
from PIL import Image, ImageDraw, ImageFont

W, H = 1920, 1080
BG = (13, 17, 23); PANEL = (22, 29, 39); PANEL2 = (28, 37, 52); BORDER = (42, 54, 72)
TEXT = (232, 238, 245); MUTED = (147, 163, 181); ACCENT = (255, 122, 26)
GREEN = (47, 191, 113); RED = (240, 68, 82)

F_BIG = "/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf"
F_REG = "/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf"

def font(size, bold=False):
    return ImageFont.truetype(F_BIG if bold else F_REG, size)

def fmt_usd(n, d=2):
    return f"${n:,.{d}f}"
def fmt_compact(n):
    for unit, div in (("T", 1e12), ("B", 1e9), ("M", 1e6), ("K", 1e3)):
        if abs(n) >= div:
            return f"${n/div:.2f}{unit}"
    return f"${n:,.0f}"
def fmt_pct(n):
    return ("+" if n > 0 else "") + f"{n:.2f}%"
def pct_color(n):
    return GREEN if n >= 0 else RED

def load_ok(pattern):
    for f in sorted(glob.glob(pattern), reverse=True):
        j = json.load(open(f))
        if isinstance(j.get("data"), (dict, list)) and j.get("data"):
            return j
    raise SystemExit(f"No successful response found for {pattern}")

def load_data():
    listings = load_ok("evidence/*listings-100.json")
    gmetrics = load_ok("evidence/*global-metrics.json")
    return listings["data"], gmetrics["data"], listings["status"]["timestamp"]

COINS, GM, FETCHED = load_data()
TOP8 = COINS[:8]
GAINERS = [c for c in COINS if c["symbol"].isascii() and c["quote"]["USD"]["percent_change_24h"] > 5]
GAINERS.sort(key=lambda c: -c["quote"]["USD"]["percent_change_24h"])
BTC = next(c for c in COINS if c["symbol"] == "BTC")
OUT = "demo/frames"
os.makedirs(OUT, exist_ok=True)

def canvas():
    img = Image.new("RGB", (W, H), BG)
    return img, ImageDraw.Draw(img)

def rounded(d, box, r, fill=None, outline=None, width=1):
    d.rounded_rectangle(box, radius=r, fill=fill, outline=outline, width=width)

def soda_mark(d, x, y, s=1.0):
    # orange soda bottle mark
    w, h = int(64*s), int(96*s)
    d.rounded_rectangle([x, y, x+w, y+h], radius=int(16*s), fill=ACCENT)
    d.rounded_rectangle([x+int(10*s), y+int(14*s), x+w-int(10*s), y+int(26*s)], radius=int(6*s), fill=(255,255,255))
    d.ellipse([x+int(18*s), y+int(44*s), x+int(30*s), y+int(56*s)], fill=(255,255,255))
    d.ellipse([x+int(36*s), y+int(60*s), x+int(46*s), y+int(70*s)], fill=(255,255,255))

def header(d, title="Soda Screener"):
    soda_mark(d, 80, 42, 0.62)
    d.text((140, 48), title, font=font(44), fill=TEXT)
    d.text((140, 96), "Live crypto dashboard & screener — powered by CoinMarketCap", font=font(24), fill=MUTED)
    # live badge (dot drawn as a circle — the ● glyph is missing from Noto Sans)
    badge = "LIVE · CMC API"
    bw = 300
    rounded(d, [W-80-bw, 48, W-80, 96], 24, fill=(18, 53, 31), outline=(31, 107, 58), width=2)
    d.ellipse([W-80-bw+28, 66, W-80-bw+44, 82], fill=(74, 222, 128))
    d.text((W-80-bw+56, 58), badge, font=font(24), fill=(74, 222, 128))
    d.text((W-80-bw+28, 104), "Updated " + FETCHED[:16].replace("T", " ") + " UTC", font=font(20), fill=MUTED)

def footer(d, text="Data: CoinMarketCap Keyless Public API  ·  Not financial advice"):
    d.text((80, H-58), text, font=font(22), fill=MUTED)

# ---------- Scene 1: title ----------
img, d = canvas()
soda_mark(d, 880, 240, 2.2)
d.text((960, 470), "SODA SCREENER", font=font(110), fill=TEXT, anchor="ma")
d.text((960, 600), "Live crypto dashboard & screener", font=font(48), fill=MUTED, anchor="ma")
d.text((960, 668), "on real CoinMarketCap data — no signup, no API key", font=font(36), fill=MUTED, anchor="ma")
rounded(d, [700, 780, 1220, 844], 32, fill=(18, 53, 31), outline=(31, 107, 58), width=2)
d.ellipse([748, 802, 768, 822], fill=(74, 222, 128))
d.text((960, 796), "LIVE  ·  CMC Keyless API", font=font(30), fill=(74, 222, 128), anchor="ma")
d.text((960, 920), "Build with CMC: API Hackathon (Round 2)  ·  Track: Dashboards", font=font(28), fill=ACCENT, anchor="ma")
img.save(f"{OUT}/s1-title.png")

# ---------- Scene 2: dashboard ----------
img, d = canvas()
header(d)
q = GM["quote"]["USD"]
stats = [
    ("TOTAL MARKET CAP", fmt_compact(q["total_market_cap"])),
    ("24H VOLUME", fmt_compact(q["total_volume_24h"])),
    ("BTC DOMINANCE", f"{GM['btc_dominance']:.1f}%"),
    ("ETH DOMINANCE", f"{GM['eth_dominance']:.1f}%"),
    ("ACTIVE CRYPTOS", f"{GM['active_cryptocurrencies']:,}"),
]
x = 80
for label, val in stats:
    rounded(d, [x, 170, x+340, 268], 12, fill=PANEL, outline=BORDER, width=1)
    d.text((x+20, 188), label, font=font(20), fill=MUTED)
    d.text((x+20, 216), val, font=font(34), fill=TEXT)
    x += 360
# table
ty = 310
d.text((80, ty), "Top coins by market cap", font=font(32), fill=TEXT)
cols = [(80, "#"), (160, "Coin"), (560, "Price"), (900, "24h"), (1080, "7d"), (1300, "Market Cap"), (1620, "24h Volume")]
for cx, label in cols:
    d.text((cx, ty+52), label, font=font(22), fill=MUTED)
y = ty+92
for c in TOP8:
    qq = c["quote"]["USD"]
    d.text((80, y), str(c["cmc_rank"]), font=font(26), fill=MUTED)
    d.text((160, y), f"{c['name']}  {c['symbol']}", font=font(26), fill=TEXT)
    d.text((560, y), fmt_usd(qq["price"], 4 if qq["price"] < 1 else 2), font=font(26), fill=TEXT)
    d.text((900, y), fmt_pct(qq["percent_change_24h"]), font=font(26), fill=pct_color(qq["percent_change_24h"]))
    d.text((1080, y), fmt_pct(qq["percent_change_7d"]), font=font(26), fill=pct_color(qq["percent_change_7d"]))
    d.text((1300, y), fmt_compact(qq["market_cap"]), font=font(26), fill=TEXT)
    d.text((1620, y), fmt_compact(qq["volume_24h"]), font=font(26), fill=TEXT)
    y += 56
footer(d)
img.save(f"{OUT}/s2-dashboard.png")

# ---------- Scene 3: screener ----------
img, d = canvas()
header(d)
d.text((80, 170), "Screener — find movers in one click", font=font(36), fill=TEXT)
chips = [("All moves", False), ("Gainers > +5% (24h)", True), ("Losers < -5%", False), ("Hot: volume > $1B", False)]
x = 80
for label, active in chips:
    w = 40 + len(label)*13
    rounded(d, [x, 232, x+w, 282], 25, fill=ACCENT if active else PANEL, outline=None if active else BORDER, width=1)
    d.text((x+20, 242), label, font=font(24), fill=(255,255,255) if active else MUTED)
    x += w + 16
ty = 330
for cx, label in [(80, "#"), (160, "Coin"), (560, "Price"), (900, "24h"), (1080, "7d"), (1300, "Market Cap"), (1620, "24h Volume")]:
    d.text((cx, ty), label, font=font(22), fill=MUTED)
y = ty+44
for c in GAINERS[:6]:
    qq = c["quote"]["USD"]
    d.text((80, y), str(c["cmc_rank"]), font=font(28), fill=MUTED)
    d.text((160, y), f"{c['name']}  {c['symbol']}", font=font(28), fill=TEXT)
    d.text((560, y), fmt_usd(qq["price"], 4 if qq["price"] < 1 else 2), font=font(28), fill=TEXT)
    d.text((900, y), fmt_pct(qq["percent_change_24h"]), font=font(28), fill=pct_color(qq["percent_change_24h"]))
    d.text((1080, y), fmt_pct(qq["percent_change_7d"]), font=font(28), fill=pct_color(qq["percent_change_7d"]))
    d.text((1300, y), fmt_compact(qq["market_cap"]), font=font(28), fill=TEXT)
    d.text((1620, y), fmt_compact(qq["volume_24h"]), font=font(28), fill=TEXT)
    y += 62
d.text((80, y+30), f"{len(GAINERS)} coins up more than 5% in the last 24 hours — out of the top 100.", font=font(26), fill=MUTED)
footer(d)
img.save(f"{OUT}/s3-screener.png")

# ---------- Scene 4: BTC detail ----------
img, d = canvas()
header(d)
qq = BTC["quote"]["USD"]
d.text((80, 170), f"Bitcoin (BTC) — Rank #1", font=font(44), fill=TEXT)
cards = [
    ("PRICE", fmt_usd(qq["price"])),
    ("MARKET CAP", fmt_compact(qq["market_cap"])),
    ("24H VOLUME", fmt_compact(qq["volume_24h"])),
    ("CIRCULATING SUPPLY", f"{BTC['circulating_supply']:,} BTC"),
]
x = 80
for label, val in cards:
    rounded(d, [x, 250, x+420, 348], 12, fill=PANEL, outline=BORDER, width=1)
    d.text((x+20, 268), label, font=font(20), fill=MUTED)
    d.text((x+20, 296), val, font=font(32), fill=TEXT)
    x += 440
d.text((80, 410), "Price change by period", font=font(32), fill=TEXT)
periods = [("1h", qq["percent_change_1h"]), ("24h", qq["percent_change_24h"]),
           ("7d", qq["percent_change_7d"]), ("30d", qq["percent_change_30d"]),
           ("60d", qq["percent_change_60d"]), ("90d", qq["percent_change_90d"])]
mx = max(1, max(abs(v) for _, v in periods))
y = 470
for label, v in periods:
    d.text((80, y), label, font=font(28), fill=MUTED)
    bw = max(8, abs(v)/mx*1100)
    d.rounded_rectangle([220, y+6, 220+bw, y+34], radius=8, fill=pct_color(v))
    d.text((1360, y), fmt_pct(v), font=font(28), fill=pct_color(v))
    y += 62
d.text((80, y+20), "Bitcoin is down over 30 days — the screener finds what's moving instead.", font=font(26), fill=MUTED)
footer(d)
img.save(f"{OUT}/s4-detail.png")

# ---------- Scene 5: end card ----------
img, d = canvas()
soda_mark(d, 880, 200, 1.6)
d.text((960, 380), "Try it live — free, no signup", font=font(56), fill=TEXT, anchor="ma")
d.text((960, 470), "prideterus.github.io/soda-screener", font=font(44), fill=ACCENT, anchor="ma")
d.text((960, 560), "Code: github.com/prideterus/soda-screener", font=font(36), fill=MUTED, anchor="ma")
d.text((960, 660), "Built for the Build with CMC: API Hackathon", font=font(36), fill=MUTED, anchor="ma")
d.text((960, 730), "#BuildwithCMC", font=font(48), fill=ACCENT, anchor="ma")
d.text((960, 850), "Data: CoinMarketCap Keyless Public API  ·  Not financial advice", font=font(26), fill=MUTED, anchor="ma")
img.save(f"{OUT}/s5-end.png")

print("frames written:", sorted(os.listdir(OUT)))
print("gainers shown:", [c["symbol"] for c in GAINERS[:6]])
