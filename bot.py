"""Voice chess bot: hold Ctrl+Space, say your move, and it is played on the chess.com board.
Run:  python bot.py          (Opera GX)
      python bot.py chrome   (Google Chrome)
Press Ctrl+C to stop.
"""
import ctypes
import os
import re
import subprocess
import sys
import time
from pathlib import Path

import speech_recognition as sr
from playwright.sync_api import sync_playwright, Error

HERE = Path(__file__).parent
JS = (HERE / "bot.js").read_text(encoding="utf-8")
sys.stdout.reconfigure(encoding="utf-8")  # keep the Windows console from crashing on "→" and Turkish letters

LOCAL, PROGRAMS = Path(os.environ["LOCALAPPDATA"]), Path(os.environ.get("PROGRAMFILES", r"C:\Program Files"))
BROWSERS = {
    # Opera GX opens with your own profile; Chrome needs a separate one because it blocks remote control on the default profile
    "opera": ([LOCAL / "Programs/Opera GX/opera.exe"], 9222, []),
    "chrome": ([PROGRAMS / "Google/Chrome/Application/chrome.exe", LOCAL / "Google/Chrome/Application/chrome.exe"],
               9223, [f"--user-data-dir={HERE / 'chrome-profile'}"]),
}
browser = sys.argv[1].lower() if len(sys.argv) > 1 else "opera"
if browser not in BROWSERS:
    sys.exit("Kullanım: python bot.py [opera|chrome]")
paths, PORT, EXTRA = BROWSERS[browser]
EXE = next((p for p in paths if p.exists()), None)
if not EXE:
    sys.exit(f"{browser} bulunamadı: {paths[0]}")

RESIGN = re.compile(r"terk|resign|pes ed|aufgeben|gebe auf|abandon|rindo")
DRAW = re.compile(r"berabere|draw|remis|tablas")
YES = re.compile(r"^\s*(evet|yes|onayla|eminim|ja|s[ií]|vale)\b")
VK_CONTROL, VK_SPACE = 0x11, 0x20
user32 = ctypes.windll.user32


def held():
    return bool(user32.GetAsyncKeyState(VK_CONTROL) & 0x8000 and user32.GetAsyncKeyState(VK_SPACE) & 0x8000)


def connect(p):
    """Connect to the running browser; if there is none (or it is still shutting down), launch it with the remote debugging port and wait."""
    for i in range(40):
        try:
            return p.chromium.connect_over_cdp(f"http://127.0.0.1:{PORT}").contexts[0]
        except Error:
            if i % 15 == 0:  # on the first try, and again in case we caught a browser that was shutting down
                subprocess.Popen([str(EXE), f"--remote-debugging-port={PORT}", *EXTRA, "https://www.chess.com/play/online"])
            time.sleep(0.5)
    sys.exit(f"{browser} tarayıcısına bağlanılamadı. Tarayıcıyı tamamen kapat (sistem tepsisindeki simge dahil) ve tekrar çalıştır.")


def chess_page(ctx):
    """The latest chess.com tab; injects the bot UI if missing (new tab / reload)."""
    pages = [pg for pg in ctx.pages if "chess.com" in pg.url]
    if not pages:
        return None
    pg = pages[-1]
    if not pg.evaluate("!!window.__satrancBot"):
        pg.evaluate(JS)
    return pg


def record():
    """Record the microphone until the keys are released."""
    with sr.Microphone() as src:
        frames = []
        while held():
            frames.append(src.stream.read(src.CHUNK))
        if len(frames) * src.CHUNK < src.SAMPLE_RATE * 0.3:  # accidental short press
            return None
        return sr.AudioData(b"".join(frames), src.SAMPLE_RATE, src.SAMPLE_WIDTH)


def recognize(audio, lang):
    try:
        res = sr.Recognizer().recognize_google(audio, language=lang, show_all=True)
    except sr.UnknownValueError:
        return []  # noise / unintelligible speech
    except sr.RequestError as e:
        print("Ses servisi hatası (internet?):", e)
        return []
    return [a["transcript"] for a in res.get("alternative", [])] if isinstance(res, dict) else []


def click(pg, kind):
    pt = pg.evaluate("k => window.__satrancBot.button(k)", kind)
    if pt:
        pg.mouse.click(*pt)
    return pt


def show(pg, key):
    print(pg.evaluate("k => window.__satrancBot.say(k)", key))


def command(pg, alts, state):
    text = alts[0].lower()
    if YES.search(text) and time.time() - state["resign_asked"] < 6:
        state["resign_asked"] = 0
        if click(pg, "resign") or click(pg, "abort"):
            pg.wait_for_timeout(700)
            click(pg, "yes")  # confirm the "Are you sure?" dialog if it appears
            show(pg, "resigned")
        else:
            show(pg, "noResign")
    elif RESIGN.search(text):
        state["resign_asked"] = time.time()  # wait for a spoken "yes" so a misheard word cannot lose the game
        show(pg, "resignAsk")
    elif DRAW.search(text):
        show(pg, "drew" if click(pg, "draw") else "noDraw")
    else:
        res = pg.evaluate("a => window.__satrancBot.handle(a)", alts)
        print(res["msg"])
        if res.get("a"):
            pg.mouse.click(*res["a"])
            pg.mouse.click(*res["b"])
            if res.get("promo"):
                try:
                    pg.click(f".promotion-piece.{res['promo']}", timeout=2000)
                except Error:
                    pass  # no dialog when auto-queen is on


with sync_playwright() as p:
    ctx = connect(p)
    print("Hazır. chess.com'da oyuna gir; Ctrl+Space basılı tut, hamleni söyle, bırak. Çıkış: Ctrl+C")
    state = {"resign_asked": 0.0}
    last_check = 0.0
    try:
        while True:
            if not held():
                if time.time() - last_check > 1:  # bring the settings box back after the tab reloads
                    last_check = time.time()
                    try:
                        chess_page(ctx)
                    except Error:
                        pass
                time.sleep(0.03)
                continue
            try:
                pg = chess_page(ctx)
                if not pg:
                    print("Açık chess.com sekmesi yok")
                    while held():
                        time.sleep(0.05)
                    continue
                show(pg, "rec")
                lang = pg.evaluate("window.__satrancBot.speechLang()")
                audio = record()
                alts = recognize(audio, lang) if audio else []
                if alts:
                    command(pg, alts, state)
                else:
                    show(pg, "unclear")
            except Error as e:
                print("Sayfa hatası:", e.message.splitlines()[0])
    except KeyboardInterrupt:
        pass
