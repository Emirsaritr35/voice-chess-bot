# Voice Chess Bot (chess.com)

Hold **Ctrl+Space**, say your move ("e4", "knight takes c4", "short castle"), and the bot plays it on the chess.com board.
Works with Opera GX and Google Chrome. Windows only.

## Installation (once)
1. Install [Python 3](https://www.python.org/downloads/). During setup, tick **"Add python.exe to PATH"**.
2. Download this project: click **Code → Download ZIP** on this page and extract it, or run
   ```
   git clone https://github.com/Emirsaritr35/voice-chess-bot.git
   ```
3. Open a terminal in the project folder and install the dependencies:
   ```
   pip install -r requirements.txt
   ```

## How to start
1. **Launch the bot.** In the project folder, double-click:
   - `Start with Opera GX.bat` for Opera GX, **or**
   - `Start with Chrome.bat` for Google Chrome.

   Or run it from a terminal in the project folder:
   ```
   python bot.py          # Opera GX
   python bot.py chrome   # Google Chrome
   ```
2. **The browser opens chess.com by itself.**
   - **Opera GX:** Fully close Opera GX before step 1 (including the system tray icon). The bot opens it with your own profile, so you stay logged in to chess.com.
   - **Chrome:** The bot opens Chrome with a separate profile (Chrome doesn't allow remote control on the default profile). Log in to chess.com once the first time; the login is kept in the `chrome-profile` folder.
3. **Start a game**, then **hold Ctrl+Space → say your move → release.** The bot plays the move; the box at the bottom left of the board shows what it heard.
4. **To stop**, press **Ctrl+C** in the black terminal window or close it.

> Keep the black terminal window open while you play — closing it stops the bot.

## Settings
Click the **⚙** icon in the box at the bottom left of the board to choose a language: **Türkçe, English, Deutsch, Español**.
The selected language changes both speech recognition and the messages in the box, and is remembered by the browser.
By default the bot uses your browser's language if it is one of these, otherwise English.

## What you can say
| Say | Plays |
|---|---|
| "e4", "e four" | pawn to e4 |
| "knight f3", "Nf3" | knight to f3 |
| "bishop c4", "rook d1", "queen h5", "king e2" | that piece to that square |
| "knight takes c4", "Nxc4" | knight captures on c4 |
| "e takes d5", "exd5" | exd5 |
| "rook a d1" | the rook on the a-file, when both rooks can go |
| "e2 e4" | from square to square |
| "short castle", "long castle" | castling |
| "e8 knight" | promotion (queen if not specified) |

If you say only a square ("f3") and no pawn can go there, it plays the only piece that can.

Other languages, for example:
- **Turkish:** "at alır c4", "atla c4'ü al", "kısa rok"
- **German:** "Springer f drei", "kurze Rochade"
- **Spanish:** "caballo a f3", "enroque corto"

**Game commands**
| Say | Does |
|---|---|
| "draw", "beraberlik", "Remis", "tablas" | offers a draw |
| "resign", "terk et", "aufgeben", "abandono" | asks for confirmation → say "yes" / "evet" / "ja" / "sí" within 5 seconds to resign |

## Notes
- Speech recognition uses Google's free service and needs an internet connection.
- The bot uses no engine; it only plays the moves you say. Still, chess.com may consider software that drives the board automatically a fair-play violation, so check their rules before using it in rated games.

Tests: `node test.js`
