// ===== CHESS.COM PROFILE =====
// Put your Chess.com username here. A link to your profile and a "Challenge me" button then appear under the puzzle.
// Leave it empty and that panel stays hidden.
const CHESS_COM_USER = "plattimer";

// ===== DAILY CHESS PUZZLE =====
// Loads today's puzzle from Lichess (free public API, no key). If that fails, it shows the saved puzzle below.
// Visitors click a piece, then a square. Only the puzzle's solution moves are accepted, so no rules engine is needed.
const FALLBACK = {
  id: "9jL9E", rating: 1900, lastMove: "c7f7", themes: ["deflection", "pin", "kingsideAttack"],
  fen: "r1b1r1k1/pp3qb1/5nQR/3p2p1/3P4/3BP1P1/PPP2PP1/R3K3 w Q - 1 1",
  solution: ["h6h8", "g8h8", "g6f7"],
};
const FILES = "abcdefgh";

function parseFen(fen) {
  const [rows, turn] = fen.split(" "), b = {};
  rows.split("/").forEach((row, i) => {
    let f = 0;
    for (const ch of row) { if (/\d/.test(ch)) f += +ch; else b[FILES[f++] + (8 - i)] = ch; }
  });
  return { b, turn };
}

// Moves are in UCI form, like "e2e4" or "e7e8q".
// shortcut: castling is only recognised as the king moving two files (e1g1), which is what Lichess puzzles use.
function applyMove(b, uci) {
  const from = uci.slice(0, 2), to = uci.slice(2, 4), p = b[from], white = p === p.toUpperCase();
  delete b[from];
  if (/p/i.test(p) && from[0] !== to[0] && !b[to]) delete b[to[0] + from[1]]; // en passant
  if (/k/i.test(p) && Math.abs(FILES.indexOf(from[0]) - FILES.indexOf(to[0])) === 2) {
    const [rf, rt] = to[0] === "g" ? ["h", "f"] : ["a", "d"];
    b[rt + to[1]] = b[rf + to[1]]; delete b[rf + to[1]];
  }
  b[to] = uci[4] ? (white ? uci[4].toUpperCase() : uci[4]) : p;
}

// self-check: replaying the saved puzzle ends with White's queen on f7 and Black's king on h8
{ const { b } = parseFen(FALLBACK.fen); FALLBACK.solution.forEach((m) => applyMove(b, m));
  console.assert(b.f7 === "Q" && b.h8 === "k" && !b.h6 && !b.g8, "puzzle replay", b);
  const c = parseFen("r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1").b; applyMove(c, "e1g1");
  console.assert(c.g1 === "K" && c.f1 === "R" && !c.h1, "castling", c); }

if (typeof document !== "undefined") {
  const root = document.getElementById("chess");
  const boardEl = root.querySelector(".board"), status = root.querySelector(".status"), movesEl = root.querySelector(".moves");
  const say = (t, tone = "") => { status.textContent = t; status.className = "status " + tone; };
  const GLYPH = { k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟" };
  const NAME = { k: "king", q: "queen", r: "rook", b: "bishop", n: "knight", p: "pawn" };
  const slow = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let pz, b, solver, step, sel, hint, last, done, flash, misses, busy, log;

  function start(puzzle) {
    pz = puzzle; ({ b, turn: solver } = parseFen(pz.fen));
    step = misses = 0; sel = hint = flash = null; done = busy = false; last = pz.lastMove || null; log = [];
    boardEl.classList.remove("won");
    const side = solver === "w" ? "White" : "Black";
    root.querySelector(".tags").replaceChildren(...(pz.themes || []).filter((t) => !/^(short|long|oneMove|veryLong|advantage|crushing|middlegame|endgame|opening)$/.test(t)).slice(0, 4).map((t) => {
      const s = document.createElement("span"); s.textContent = t.replace(/([A-Z])/g, " $1").toLowerCase(); return s;
    }));
    root.querySelector(".open").href = "https://lichess.org/training/" + pz.id;
    say(`${side} to move. Find the best move.`);
    draw();
  }

  function draw() {
    const ranks = solver === "w" ? [8, 7, 6, 5, 4, 3, 2, 1] : [1, 2, 3, 4, 5, 6, 7, 8];
    const files = solver === "w" ? FILES : [...FILES].reverse().join("");
    boardEl.replaceChildren(...ranks.flatMap((r, ri) => [...files].map((f, fi) => {
      const sq = f + r, p = b[sq], btn = document.createElement("button");
      btn.type = "button"; btn.dataset.sq = sq;
      btn.className = ((FILES.indexOf(f) + r) % 2 ? "lt" : "dk")
        + (sq === sel ? " sel" : "") + (sq === hint ? " hint" : "")
        + (last && (sq === last.slice(0, 2) || sq === last.slice(2, 4)) ? " last" : "")
        + (flash && flash.sq === sq ? " " + flash.tone : "");
      if (fi === 0) btn.dataset.rank = r;
      if (ri === 7) btn.dataset.file = f;
      if (p) {
        const pc = document.createElement("span");
        pc.className = p === p.toUpperCase() ? "pc w" : "pc b";
        pc.textContent = GLYPH[p.toLowerCase()] + "︎"; // text style, so phones don't draw the pawn as an emoji
        btn.append(pc);
      }
      btn.setAttribute("aria-label", sq + (p ? `, ${p === p.toUpperCase() ? "white" : "black"} ${NAME[p.toLowerCase()]}` : ""));
      return btn;
    })));
    movesEl.textContent = log.join("   ");
  }

  // Slide the piece now on square `to` from square `from`, so moves glide instead of jumping. back: slide out and return (a wrong try).
  function glide(from, to, back) {
    if (slow) return Promise.resolve();
    const a = boardEl.querySelector(`[data-sq="${from}"]`).getBoundingClientRect(), z = boardEl.querySelector(`[data-sq="${to}"]`).getBoundingClientRect();
    const pc = boardEl.querySelector(`[data-sq="${back ? from : to}"] .pc`);
    if (!pc) return Promise.resolve();
    const d = `translate(${z.left - a.left}px, ${z.top - a.top}px)`;
    const frames = back ? [{ transform: "none" }, { transform: d, offset: 0.45 }, { transform: d, offset: 0.6 }, { transform: "none" }]
      : [{ transform: `translate(${a.left - z.left}px, ${a.top - z.top}px)` }, { transform: "none" }];
    pc.style.zIndex = 2;
    return pc.animate(frames, { duration: back ? 520 : 240, easing: "cubic-bezier(.2, .8, .3, 1)" }).finished;
  }

  const words = (uci) => { const p = b[uci.slice(0, 2)], cap = b[uci.slice(2, 4)];
    return `${GLYPH[p.toLowerCase()]} ${uci.slice(0, 2)}${cap ? "×" : "–"}${uci.slice(2, 4)}`; };

  async function play(uci, mine) {
    log.push(words(uci) + (mine ? " ✓" : ""));
    applyMove(b, uci); last = uci; step++;
    flash = mine ? { sq: uci.slice(2, 4), tone: "good" } : null;
    draw();
    await glide(uci.slice(0, 2), uci.slice(2, 4));
  }

  boardEl.addEventListener("click", async (e) => {
    const sq = e.target.closest("button")?.dataset.sq;
    if (!sq || done || busy) return;
    const p = b[sq], mine = p && (p === p.toUpperCase()) === (solver === "w");
    if (mine) { sel = sel === sq ? null : sq; flash = null; draw(); return; }
    if (!sel) return;
    const tried = sel + sq; sel = null; busy = true;
    // shortcut: only the exact Lichess line is accepted, though Lichess also accepts any other mate on the final move
    if (tried === pz.solution[step].slice(0, 4)) {
      hint = null;
      const left = Math.ceil((pz.solution.length - step - 1) / 2);
      await play(pz.solution[step], true);
      if (step >= pz.solution.length) {
        done = true; boardEl.classList.add("won");
        say(misses ? `Solved, with ${misses} wrong ${misses === 1 ? "try" : "tries"} along the way.` : "Solved on the first try. Well played.", "win");
      } else {
        say(`Good move. ${left} more to find.`, "ok");
        await new Promise((r) => setTimeout(r, 650));
        await play(pz.solution[step], false);
        say("Your opponent replied. Your move.", "ok");
      }
    } else {
      misses++;
      flash = { sq, tone: "bad" }; draw();
      say("Not the best move. Try again.", "err");
      await glide(tried.slice(0, 2), sq, true);
      flash = null; draw();
    }
    busy = false;
  });
  root.querySelector(".hintbtn").addEventListener("click", () => { if (!done && !busy) { hint = pz.solution[step].slice(0, 2); sel = null; draw(); say("This piece moves next."); } });
  root.querySelector(".reset").addEventListener("click", () => start(pz));

  if (CHESS_COM_USER) {
    const cc = root.querySelector(".cc"), user = encodeURIComponent(CHESS_COM_USER.toLowerCase());
    const link = cc.querySelector(".cc-user");
    link.textContent = CHESS_COM_USER; link.href = "https://www.chess.com/member/" + user;
    cc.querySelector(".cc-play").href = "https://www.chess.com/play/online/new?opponent=" + user;
    cc.hidden = false;
  }

  fetch("https://lichess.org/api/puzzle/daily")
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
    .then((d) => (d.puzzle && d.puzzle.fen ? start(d.puzzle) : Promise.reject("no fen")))
    .catch(() => start(FALLBACK));
}
