// Voice chess bot: plays the spoken move (e.g. "e4", "knight takes c4", "short castle") on the chess.com board.
(() => {
const FILES = 'abcdefgh';

// Word → SAN fragment. All languages share one dictionary; conflicting words are noted below.
const WORDS = {
  // letter names (tr / en / de / es)
  a: 'a', be: 'b', bee: 'b', ce: 'c', se: 'c', see: 'c', sea: 'c', zeh: 'c', de: 'd', dee: 'd',
  fe: 'f', ef: 'f', efe: 'f', ge: 'g', gee: 'g', he: 'h', ha: 'h', aitch: 'h', hache: 'h',
  // pieces
  knight: 'N', night: 'N', bishop: 'B', rook: 'R', queen: 'Q', king: 'K', pawn: '',
  springer: 'N', pferd: 'N', läufer: 'B', laeufer: 'B', turm: 'R', dame: 'Q', könig: 'K', koenig: 'K', bauer: '',
  caballo: 'N', alfil: 'B', torre: 'R', dama: 'Q', reina: 'Q', rey: 'K', peón: '', peon: '',
  // numbers
  one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8',
  eins: '1', ein: '1', zwei: '2', zwo: '2', drei: '3', vier: '4', fünf: '5', fuenf: '5', sechs: '6', sieben: '7', acht: '8',
  uno: '1', dos: '2', tres: '3', cuatro: '4', cinco: '5', seis: '6', siete: '7', ocho: '8',
  // filler words such as "alır" (takes)
  al: '', yer: '', takes: '', take: '', captures: '', x: '',
};
// Turkish words take suffixes ("dörde", "atla", "fili", "alıyor") — match by stem. Numbers first so "altı" (6) wins over "al".
const STEMS = [['bir', '1'], ['iki', '2'], ['üç', '3'], ['uc', '3'], ['dör', '4'], ['dor', '4'],
  ['beş', '5'], ['bes', '5'], ['altı', '6'], ['alti', '6'], ['yedi', '7'], ['sekiz', '8'],
  ['at', 'N'], ['fil', 'B'], ['kale', 'R'], ['vezir', 'Q'], ['şah', 'K'], ['sah', 'K'], ['piyon', ''],
  ['alı', ''], ['alir', ''], ['yiy', '']];

function parse(text, lang = 'tr') {
  const t0 = text.replace(/['’]\S*/g, '').trim();  // "f3'e" -> "f3"
  const low = t0.toLocaleLowerCase('tr');
  if (/uzun rok|long castle|queen ?side|lange rochade|enroque largo|o-o-o|0-0-0/.test(low)) return { castle: 'Q' };
  if (/kısa rok|kisa rok|short castle|king ?side|kurze rochade|enroque corto|^rok$|^rochade$|^enroque$|o-o|0-0|^castle/.test(low))
    return { castle: 'K' };

  const tokens = t0.split(/[\s,.\-!?]+/).filter(Boolean);
  let s = '';
  tokens.forEach((raw, i) => {
    if (/^[NBRQK]x?[a-h]?[1-8]?x?[a-h][1-8]/.test(raw)) return void (s += raw.replace(/[x+#=]/g, ''));
    if (/^[nrqk]x?[a-h]?[1-8]?x?[a-h][1-8]/.test(raw)) return void (s += raw[0].toUpperCase() + raw.slice(1).replace(/[x+#=]/g, ''));
    const w = raw.toLocaleLowerCase('tr');
    // Spanish "torre a d1" = "rook to d1": 'a' is a preposition, drop it when a letter follows
    if (lang === 'es' && w === 'a' && i + 1 < tokens.length && /^[a-zà-ÿ]/.test(tokens[i + 1].toLowerCase())
      && !/^[1-8]$/.test(WORDS[tokens[i + 1].toLowerCase()] || '')) return;
    if (w in WORDS) return void (s += WORDS[w]);
    const stem = STEMS.find(([k]) => w.startsWith(k));
    if (stem) return void (s += stem[1]);
    if (/^[a-h1-8x]+$/.test(w)) return void (s += w.replace(/x/g, ''));
    const sq = w.match(/^([a-h][1-8])\p{L}+$/u);  // "c4ü", "d5i" (suffix without an apostrophe)
    if (sq) s += sq[1];
  });

  const sq = [...s.matchAll(/[a-h][1-8]/g)];
  if (!sq.length) return null;
  const piece = /^[NBRQK]/.test(s) ? s[0] : null;
  const last = sq[sq.length - 1];
  const promo = (s.slice(last.index + 2).match(/[QRBN]/) || [])[0] || null;
  if (sq.length >= 2) return { piece, from: sq[sq.length - 2][0], to: last[0], promo };
  const before = s.slice(piece ? 1 : 0, last.index);
  return { piece, to: last[0], promo,
    fileHint: (before.match(/[a-h]/) || [])[0] || null,
    rankHint: (before.match(/[1-8]/) || [])[0] || null };
}

const xy = sq => [FILES.indexOf(sq[0]), +sq[1] - 1];
const name = (f, r) => FILES[f] + (r + 1);

function clear(board, [f1, r1], [f2, r2]) {
  const df = Math.sign(f2 - f1), dr = Math.sign(r2 - r1);
  for (let f = f1 + df, r = r1 + dr; f !== f2 || r !== r2; f += df, r += dr)
    if (board[name(f, r)]) return false;
  return true;
}

// shortcut: no pin or check detection; chess.com rejects illegal moves anyway.
function reach(board, me, from, to, type) {
  const a = xy(from), b = xy(to), df = b[0] - a[0], dr = b[1] - a[1];
  const adf = Math.abs(df), adr = Math.abs(dr);
  switch (type) {
    case 'n': return adf * adr === 2;
    case 'k': return Math.max(adf, adr) === 1;
    case 'b': return adf === adr && adf > 0 && clear(board, a, b);
    case 'r': return (df === 0) !== (dr === 0) && clear(board, a, b);
    case 'q': return (adf === adr || df === 0 || dr === 0) && (adf || adr) > 0 && clear(board, a, b);
    case 'p': {
      const dir = me === 'w' ? 1 : -1, start = me === 'w' ? 1 : 6;
      if (df === 0) {
        if (board[to]) return false;
        if (dr === dir) return true;
        return dr === 2 * dir && a[1] === start && !board[name(a[0], a[1] + dir)];
      }
      if (adf !== 1 || dr !== dir) return false;
      const t = board[to];
      if (t) return t[0] !== me;
      const behind = board[name(b[0], b[1] - dir)];  // en passant
      return b[1] === (me === 'w' ? 5 : 2) && !!behind && behind === (me === 'w' ? 'bp' : 'wp');
    }
  }
  return false;
}

// On error returns { error: message key, sq, list } — the message is shown in the selected language.
function resolve(board, me, mv) {
  if (mv.castle) { const r = me === 'w' ? '1' : '8'; return { from: 'e' + r, to: (mv.castle === 'K' ? 'g' : 'c') + r }; }
  const to = mv.to;
  if (board[to] && board[to][0] === me) return { error: 'own', sq: to };
  let from = mv.from;
  if (from) {
    if (!board[from] || board[from][0] !== me) return { error: 'noPiece', sq: from };
  } else {
    const find = types => Object.keys(board).filter(sq => {
      const p = board[sq];
      return p[0] === me && types.includes(p[1]) && reach(board, me, sq, to, p[1])
        && (!mv.fileHint || sq[0] === mv.fileHint) && (!mv.rankHint || sq[1] === mv.rankHint);
    });
    let c = find(mv.piece ? [mv.piece.toLowerCase()] : ['p']);
    if (!mv.piece && !c.length) c = find(['n', 'b', 'r', 'q', 'k']);  // "f3" was said and no pawn can go there: take the only piece that can
    if (!c.length) return { error: 'noReach', sq: to };
    if (c.length > 1) return { error: 'multi', sq: to, list: c.join(', ') };
    from = c[0];
  }
  const lastRank = me === 'w' ? '8' : '1';
  const promo = board[from][1] === 'p' && to[1] === lastRank ? me + (mv.promo || 'Q').toLowerCase() : null;
  return { from, to, promo };
}

const LANGS = { tr: ['Türkçe', 'tr-TR'], en: ['English', 'en-US'], de: ['Deutsch', 'de-DE'], es: ['Español', 'es-ES'] };
const T = {
  tr: { hint: 'Konuşmak için Ctrl+Space basılı tut', rec: 'Dinliyorum…', noBoard: 'tahta bulunamadı', unclear: 'anlaşılmadı',
    own: '{sq} karesinde kendi taşın var', noPiece: '{sq} karesinde taşın yok', noReach: '{sq} karesine gidebilen taş yok',
    multi: '{sq} için birden fazla taş var ({list}), hangisi?', resignAsk: 'Terk etmek için 5 saniye içinde "evet" de',
    resigned: 'Oyun terk edildi', noResign: 'Terk Et butonu bulunamadı', drew: 'Beraberlik teklif edildi',
    noDraw: 'Beraberlik butonu bulunamadı', settings: 'Ayarlar', lang: 'Dil' },
  en: { hint: 'Hold Ctrl+Space to speak', rec: 'Listening…', noBoard: 'board not found', unclear: 'not understood',
    own: 'your own piece is on {sq}', noPiece: 'you have no piece on {sq}', noReach: 'no piece can reach {sq}',
    multi: 'more than one piece can reach {sq} ({list}), which one?', resignAsk: 'Say "yes" within 5 seconds to resign',
    resigned: 'Game resigned', noResign: 'Resign button not found', drew: 'Draw offered',
    noDraw: 'Draw button not found', settings: 'Settings', lang: 'Language' },
  de: { hint: 'Strg+Leertaste gedrückt halten zum Sprechen', rec: 'Ich höre zu…', noBoard: 'Brett nicht gefunden',
    unclear: 'nicht verstanden', own: 'auf {sq} steht deine eigene Figur', noPiece: 'auf {sq} steht keine Figur von dir',
    noReach: 'keine Figur kann {sq} erreichen', multi: 'mehrere Figuren können {sq} erreichen ({list}), welche?',
    resignAsk: 'Sag innerhalb von 5 Sekunden "ja", um aufzugeben', resigned: 'Partie aufgegeben',
    noResign: 'Aufgeben-Knopf nicht gefunden', drew: 'Remis angeboten', noDraw: 'Remis-Knopf nicht gefunden',
    settings: 'Einstellungen', lang: 'Sprache' },
  es: { hint: 'Mantén Ctrl+Espacio para hablar', rec: 'Escuchando…', noBoard: 'tablero no encontrado', unclear: 'no entendido',
    own: 'tienes tu propia pieza en {sq}', noPiece: 'no tienes pieza en {sq}', noReach: 'ninguna pieza puede llegar a {sq}',
    multi: 'varias piezas pueden llegar a {sq} ({list}), ¿cuál?', resignAsk: 'Di "sí" en 5 segundos para abandonar',
    resigned: 'Partida abandonada', noResign: 'Botón de abandonar no encontrado', drew: 'Tablas ofrecidas',
    noDraw: 'Botón de tablas no encontrado', settings: 'Ajustes', lang: 'Idioma' },
};
const fmt = (lang, key, v = {}) => (T[lang][key] || key).replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');

if (typeof module !== 'undefined') module.exports = { parse, resolve, T };
if (typeof window === 'undefined' || window.__voiceChessBot) return;

// default: the browser's language if supported, otherwise English
const lang = () => [localStorage.voiceChessBotLang, navigator.language.slice(0, 2)].find(l => LANGS[l]) || 'en';

function readBoard() {
  const el = document.querySelector('wc-chess-board, chess-board');
  if (!el) return null;
  const board = {};
  el.querySelectorAll('.piece').forEach(p => {
    const sq = [...p.classList].find(c => /^square-\d\d$/.test(c));
    const pc = [...p.classList].find(c => /^[wb][pnbrqk]$/.test(c));
    if (sq && pc) board[FILES[+sq[7] - 1] + sq[8]] = pc;
  });
  return { el, board, me: el.classList.contains('flipped') ? 'b' : 'w' };
}

function center(el, sq, me) {
  const r = el.getBoundingClientRect(), s = r.width / 8;
  const [f, k] = xy(sq);
  const x = me === 'w' ? f : 7 - f, y = me === 'w' ? 7 - k : k;
  return [r.left + (x + 0.5) * s, r.top + (y + 0.5) * s];
}

// Status box at the bottom left + ⚙ settings (language choice, saved in the browser)
const ui = document.createElement('div');
ui.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:999999;background:#111e;color:#fff;'
  + 'font:15px sans-serif;padding:8px 10px;border-radius:8px;max-width:440px;display:flex;flex-direction:column;gap:6px';
ui.innerHTML = '<div style="display:flex;gap:8px;align-items:center"><button aria-expanded="false" '
  + 'style="background:none;border:0;color:#fff;font-size:18px;cursor:pointer">⚙</button><span>🎤</span><span></span></div>'
  + '<label style="display:none;gap:6px;align-items:center"><span></span><select></select></label>';
const [gear, , status] = ui.firstChild.children;
const panel = ui.lastChild, select = panel.querySelector('select');
select.innerHTML = Object.entries(LANGS).map(([k, [n]]) => `<option value="${k}">${n}</option>`).join('');
function refresh() {
  select.value = lang();
  gear.title = gear.ariaLabel = fmt(lang(), 'settings');
  panel.firstChild.textContent = fmt(lang(), 'lang');
}
gear.onclick = () => { const open = panel.style.display === 'none'; panel.style.display = open ? 'flex' : 'none'; gear.ariaExpanded = open; };
select.onchange = () => { localStorage.voiceChessBotLang = select.value; refresh(); say('hint'); };
document.body.appendChild(ui);
// Keep Ctrl+Space from scrolling the page or triggering anything else
addEventListener('keydown', e => { if (e.ctrlKey && e.code === 'Space') e.preventDefault(); }, true);

function say(key, vars) {
  const m = fmt(lang(), key, vars);
  status.textContent = m;
  return m;
}

// chess.com game buttons: matched by class name, aria-label, title or text (whatever chess.com's UI language)
const BUTTONS = {
  resign: /resign|terk et|aufgeben|abandonar/i,
  draw: /\bdraw\b|draw-button|beraberlik|remis|tablas/i,
  abort: /\babort\b|abort-button/i,
  yes: /^(yes|evet|onayla|confirm|ja|sí|si)$/i,  // button in the confirmation dialog (matched by its text only)
};

function button(kind) {
  const re = BUTTONS[kind];
  for (const el of document.querySelectorAll('button, [role=button]')) {
    if (ui.contains(el)) continue;
    const label = kind === 'yes' ? el.innerText.trim()
      : [String(el.className), el.getAttribute('aria-label'), el.title, el.innerText].join(' ');
    const r = el.getBoundingClientRect();
    if (r.width && r.height && re.test(label)) return [r.left + r.width / 2, r.top + r.height / 2];
  }
  return null;
}

// Python passes the alternatives it heard; gets back the points to click.
window.__voiceChessBot = { button, say, speechLang: () => LANGS[lang()][1], lang, handle(alts) {
  const st = readBoard();
  if (!st) return { msg: say(`"${alts[0]}" — ${fmt(lang(), 'noBoard')}`) };
  let err = fmt(lang(), 'unclear');
  for (const alt of alts) {
    const mv = parse(alt, lang());
    if (!mv) continue;
    const r = resolve(st.board, st.me, mv);
    if (r.error) { err = fmt(lang(), r.error, r); continue; }
    return { a: center(st.el, r.from, st.me), b: center(st.el, r.to, st.me), promo: r.promo,
      msg: say(`"${alt}" → ${r.from}-${r.to}`) };
  }
  return { msg: say(`"${alts[0]}" — ${err}`) };
} };
refresh();
say('hint');
})();
