import { Chess, Move, Square, DEFAULT_POSITION } from "chess.js";
import * as S from "./scene";
import { levels, volumes, start, cue } from "./audio";
const $ = (id: string) => document.getElementById(id) as any;
const areas = [
  "Kale Avlusu",
  "Yanardağ",
  "Kuzey Krallığı",
  "Roma Arenası",
  "Orman Tapınağı",
  "Mısır Sarayı",
  "Gökyüzü Krallığı",
];
const modes = [
  "Bilgisayara karşı",
  "İki oyuncu",
  "Antrenörlü maç",
  "Serbest antrenman",
  "Açılış çalışması",
  "Taktik bulmacası",
  "Sefer",
];
const names = {
  p: "Piyon",
  n: "At",
  b: "Fil",
  r: "Kale",
  k: "Şah",
  q: "Vezir",
};
const openings = [
  ["İtalyan", "e4 e5 Nf3 Nc6 Bc4 Bc5"],
  ["Sicilya", "e4 c5 Nf3 d6 d4 cxd4 Nxd4"],
  ["Vezir Gambiti", "d4 d5 c4 e6 Nc3 Nf6"],
  ["İspanyol", "e4 e5 Nf3 Nc6 Bb5 a6"],
];
const puzzles = [
  "7k/5ppp/8/8/8/8/8/R5K1 w - - 0 1",
  "7k/8/5KQ1/8/8/8/8/8 w - - 0 1",
  "6rk/6pp/7N/8/8/8/8/4K3 w - - 0 1",
];
const panel = $("panel"),
  article = document.querySelector("article");
let game = new Chess(),
  mode = 0,
  area = 0,
  skill = 1,
  lesson = 0,
  fen = DEFAULT_POSITION,
  anim = 0,
  quality = 0,
  labels = true,
  active = false,
  busy = false,
  demo = false,
  selected = "",
  viewIndex = 0;
let last: Move,
  worker: Worker,
  revision = 0,
  db: IDBDatabase,
  timeout: any;
let saved = JSON.parse(localStorage.getItem("empire") || "null"),
  unlocked = Number(localStorage.getItem("sefer") || 0);
try {
  const req = indexedDB.open("empires", 1);
  req.onupgradeneeded = () => req.result.createObjectStore("games");
  req.onsuccess = () => {
    db = req.result;
    const q = db.transaction("games").objectStore("games").get("current");
    q.onsuccess = () => {
      if (!saved && q.result) {
        saved = q.result;
        $("resume").hidden = false;
      }
    };
  };
} catch {}
function save() {
  if (demo) return;
  saved = { mode, area, skill, lesson, fen, moves: game.history() };
  try {
    localStorage.setItem("empire", JSON.stringify(saved));
  } catch {}
  try {
    db?.transaction("games", "readwrite")
      .objectStore("games")
      .put(saved, "current");
  } catch {}
}
function show(title, content) {
  article.innerHTML = "<h2>" + title + "</h2>" + content;
  panel.showModal();
  S.freeze(true);
}
function close() {
  panel.close();
  S.freeze(false);
}
function options(list, i = 0) {
  return list
    .map(
      (s, j) =>
        '<option value="' +
        j +
        '" ' +
        (i === j ? "selected" : "") +
        ">" +
        s +
        "</option>",
    )
    .join("");
}
function field(id, label, list, i = 0) {
  return (
    "<label>" +
    label +
    '<select id="' +
    id +
    '">' +
    options(list, i) +
    "</select></label>"
  );
}
let pieceSize = 0;
function settings() {
  show(
    "Ayarlar",
    field("area", "Arena", areas, area) +
      field("pieceSize", "Taş boyutu", ["Standart", "Büyük"], pieceSize) +
      field(
        "quality",
        "Grafik",
        ["Otomatik", "Ultra", "Yüksek", "Orta", "Performans"],
        quality,
      ) +
      field(
        "anim",
        "Animasyon",
        ["Sinematik", "Kısa", "Sadece savaş", "Kapalı"],
        anim,
      ) +
      '<label>Koordinatlar<input id="labels" type="checkbox" ' +
      (labels ? "checked" : "") +
      "></label>" +
      ["Müzik", "Çevre", "Efektler"]
        .map(
          (l, i) =>
            "<label>" +
            l +
            '<input type="range" id="vol' +
            i +
            '" value="' +
            levels[i] * 100 +
            '"></label>',
        )
        .join("") +
      '<a style="color:#eac381" href="/credits.txt" target="_blank">Kaynaklar ve lisanslar · 0.11.0</a><button id="done" class="prime">Tamam</button>',
  );
  $("area").disabled = active && mode === 6;
  article.oninput = () => {
    levels.forEach((_, i) => (levels[i] = Number($("vol" + i).value) / 100));
    volumes();
    const changed =
      area !== +$("area").value || pieceSize !== +$("pieceSize").value;
    pieceSize = +$("pieceSize").value;
    S.setSize(pieceSize === 1);
    area = +$("area").value;
    quality = +$("quality").value;
    anim = +$("anim").value;
    labels = $("labels").checked;
    S.configure(area, quality, labels);
    if (changed) {
      S.layout(active ? game : new Chess(), !active);
      selected = "";
      if (active) S.mark("", [], game.history({ verbose: true }).pop());
    }
    $("arena").textContent = areas[area].toLocaleUpperCase("tr");
    localStorage.setItem(
      "prefs",
      JSON.stringify({ area, quality, anim, labels, levels, pieceSize }),
    );
    if (active) save();
  };
  $("done").onclick = close;
}
function setup() {
  show(
    "Yeni oyun",
    field("mode", "Mod", modes, mode) +
      field("zone", "Arena", areas, area) +
      '<div id="preview"></div>' +
      field(
        "level",
        "Zorluk",
        ["Başlangıç", "Kolay", "Orta", "Zor", "Uzman"],
        skill,
      ) +
      field(
        "exercise",
        "Ders",
        openings.map((a) => a[0]),
      ) +
      '<p id="desc"></p><button id="play" class="prime">Oyuna başla</button>',
  );
  function update() {
    const m = +$("mode").value;
    if (m === 6) $("zone").value = String(Math.min(unlocked, 6));
    $("zone").disabled = m === 6;
    $("preview").style.backgroundImage = "url(/" + $("zone").value + ".webp)";
    $("level").parentNode.hidden = ![0, 2].includes(m);
    $("exercise").parentNode.hidden = ![4, 5].includes(m);
    $("exercise").innerHTML = options(
      m === 5
        ? puzzles.map((_, i) => "Tek hamlede mat " + (i + 1))
        : openings.map((a) => a[0]),
    );
    $("desc").textContent = [
      "Beyaz taşlarla Stockfish’e karşı oyna.",
      "Aynı cihazda sırayla hamle yapın.",
      "Her turda bir hamle önerisi al.",
      "İki tarafı da yönet ve istediğin konumda ipucu al.",
      "İki rengin hamlelerini sırayla uygula.",
      "Beyaz oynar ve tek hamlede mat eder.",
      unlocked >= 7
        ? "Yedi krallık fethedildi."
        : "Bölüm " +
          (unlocked + 1) +
          " / 7 · Rakibi mat ederek sonraki arenayı aç.",
    ][m];
  }
  update();
  $("mode").onchange = update;
  $("zone").onchange = update;
  $("play").onclick = () => {
    mode = +$("mode").value;
    area = +$("zone").value;
    skill =
      mode === 6 ? Math.min(4, Math.floor(area * 0.8)) : +$("level").value;
    lesson = +$("exercise").value;
    fen = mode === 5 ? puzzles[lesson] : DEFAULT_POSITION;
    begin();
  };
}
function cancel() {
  revision++;
  worker?.terminate();
  clearTimeout(timeout);
}
function home() {
  cancel();
  close();
  active = false;
  demo = false;
  $("hud").hidden = true;
  $("welcome").hidden = false;
  $("resume").hidden = !saved;
  S.layout(new Chess(), true);
}
function begin(moves = []) {
  cancel();
  close();
  game = new Chess(fen);
  for (const m of moves) game.move(m);
  active = true;
  busy = false;
  demo = false;
  selected = "";
  last = game
    .history({ verbose: true })
    .filter((m) => m.captured)
    .pop();
  $("welcome").hidden = true;
  $("hud").hidden = false;
  viewIndex = 0;
  S.angle(0);
  S.configure(area, quality, labels);
  save();
  refresh();
}
function auto() {
  return [0, 2, 6].includes(mode) && game.turn() === "b";
}
function lessonMove() {
  return openings[lesson][1].split(" ")[game.history().length];
}
function refresh() {
  S.layout(game);
  S.mark("", [], game.history({ verbose: true }).pop());
  $("actions").style.display = "";
  $("skip").hidden = true;
  $("home").hidden = $("settings").hidden = false;
  $("arena").textContent = areas[area].toLocaleUpperCase("tr");
  const turn = game.turn() === "w" ? "Beyaz" : "Siyah",
    end = game.isGameOver();
  $("status").textContent = game.isCheckmate()
    ? "Mat · " + (turn === "Beyaz" ? "Siyah" : "Beyaz") + " kazandı"
    : game.isStalemate()
      ? "Pat"
      : end
        ? "Berabere"
        : (game.inCheck() ? "Şah · " : "") + turn + " oynar";
  $("note").textContent =
    mode === 4
      ? lessonMove()
        ? "Sıradaki hamle · " + lessonMove()
        : "Açılışı tamamladın"
      : mode === 5
        ? end
          ? "Bulmaca çözüldü"
          : "Tek hamlede mat et"
        : modes[mode];
  $("history").textContent = game
    .history()
    .map((m, i) => (i % 2 ? "" : i / 2 + 1 + ". ") + m)
    .join("  ");
  $("history").scrollLeft = 99999;
  $("replay").disabled = !last;
  if (game.inCheck()) cue("k", "check");
  if (end && mode === 6 && game.isCheckmate() && game.turn() === "b") {
    unlocked = Math.max(unlocked, area + 1);
    localStorage.setItem("sefer", String(unlocked));
    $("note").textContent =
      unlocked === 7
        ? "Sefer tamamlandı"
        : "Yeni arena açıldı · " + areas[unlocked];
  }
  if (!end && (auto() || mode === 2)) think(auto());
}
function think(play) {
  if (game.isGameOver() || busy) return;
  cancel();
  const id = revision;
  $("note").textContent = "Stockfish düşünüyor…";
  worker = new Worker("/stockfish-17.1-lite-single-03e3232.js");
  function result(lan) {
    if (revision !== id) return;
    cancel();
    const moves = game.moves({ verbose: true }),
      m = moves.find((m) => m.lan === lan);
    if (!m) {
      $("note").textContent = "Motor açılamadı · Yerel hamle seçimi";
      if (play)
        move(
          moves.sort((a, b) => Number(!!b.captured) - Number(!!a.captured))[0],
        );
      return;
    }
    if (play) move(m);
    else {
      $("note").textContent =
        names[m.piece] +
        " · " +
        m.from +
        " → " +
        m.to +
        (m.captured
          ? " · " + names[m.captured] + " alır"
          : m.san.includes("+")
            ? " · Şah çeker"
            : "");
      S.mark(m.from, [m] as any);
    }
  }
  worker.onmessage = (e) => {
    if (e.data === "uciok") {
      worker.postMessage(
        "setoption name Skill Level value " +
          (play ? [0, 4, 9, 15, 20][skill] : 20),
      );
      worker.postMessage("position fen " + game.fen());
      worker.postMessage(
        "go movetime " + (play ? [120, 270, 480, 900, 1700][skill] : 650),
      );
    }
    if (String(e.data).startsWith("bestmove ")) result(e.data.split(" ")[1]);
  };
  worker.onerror = () => result("");
  timeout = setTimeout(() => result(""), 13000);
  worker.postMessage("uci");
}
function movie(m, replay = false, sample = false) {
  busy = true;
  $("actions").style.display = "none";
  $("skip").hidden = false;
  $("home").hidden = $("settings").hidden = true;
  $("status").textContent = names[m.piece] + "　" + m.from + " → " + m.to;
  $("note").textContent = m.captured ? names[m.captured] + " alınıyor" : "";
  S.mark();
  if (replay) S.layout(new Chess(m.before));
  S.animate(
    m,
    replay ? 0 : anim,
    () => {
      if (!replay && anim === 0 && (game.isCheckmate() || game.isStalemate())) {
        S.layout(game);
        $("status").textContent = game.isCheckmate() ? "Şah mat" : "Pat";
        $("note").textContent = "";
        S.finale(game, () => {
          busy = false;
          refresh();
        });
        return;
      }
      busy = false;
      if (sample) {
        S.configure(area, quality, labels);
        home();
        return;
      }
      refresh();
    },
    sample ? 0 : -1,
  );
}
function move(m) {
  if (mode === 4 && lessonMove() && m.san !== lessonMove()) {
    $("note").textContent = "Tekrar dene · " + lessonMove();
    return;
  }
  if (mode === 5 && !m.san.includes("#")) {
    $("note").textContent = "Mat olmadı, yeniden dene";
    return;
  }
  cancel();
  selected = "";
  const played = game.move(m);
  if (played.captured) last = played;
  save();
  movie(played);
}
function choose(s) {
  if (!active || busy || auto() || game.isGameOver() || !s) return;
  const moves = selected
    ? game
        .moves({ square: selected as Square, verbose: true })
        .filter((m) => m.to === s)
    : [];
  if (moves.length > 1) {
    show(
      "Terfi",
      moves
        .map(
          (m) =>
            '<button id="prom' +
            m.promotion +
            '">' +
            names[m.promotion] +
            "</button>",
        )
        .join(""),
    );
    for (let m of moves)
      $("prom" + m.promotion).onclick = () => {
        close();
        move(m);
      };
  } else if (moves.length) move(moves[0]);
  else {
    selected = game.get(s)?.color === game.turn() ? s : "";
    if (selected) cue("", "pick");
    S.mark(
      selected,
      selected ? (game.moves({ square: s, verbose: true }) as any) : [],
    );
  }
}
let pinch = 0;
let down: any = null;
const stage = $("stage");
stage.onpointerdown = (e) => {
  if (!active || busy || down) return;
  stage.setPointerCapture(e.pointerId);
  down = {
    x: e.clientX,
    y: e.clientY,
    s: S.pick(e.clientX, e.clientY),
    drag: false,
  };
};
stage.onpointermove = (e) => {
  if (!down || busy) return;
  let dx = e.clientX - down.x,
    dy = e.clientY - down.y;
  if (Math.hypot(dx, dy) > 8 || down.drag) {
    if (
      !down.drag &&
      down.s &&
      game.get(down.s)?.color === game.turn() &&
      selected !== down.s
    )
      choose(down.s);
    down.drag = true;
    if (!down.s) {
      S.camera(-dx * 0.008, dy * 0.007);
      down.x = e.clientX;
      down.y = e.clientY;
    }
  }
};
stage.onpointerup = (e) => {
  if (down && (!down.drag || down.s)) choose(S.pick(e.clientX, e.clientY));
  down = null;
};
stage.onpointercancel = () => (down = null);
stage.ontouchmove = (e) => {
  if (e.touches.length !== 2 || busy || !active) return;
  e.preventDefault();
  down = null;
  const [a, b] = e.touches,
    d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  if (pinch && d) S.camera(0, 0, pinch / d);
  pinch = d;
};
stage.ontouchend = () => (pinch = 0);
stage.onwheel = (e) => {
  if (active && !busy) S.camera(0, 0, e.deltaY > 0 ? 1.07 : 0.93);
};
$("skip").onclick = S.skip;
$("hint").onclick = () => {
  if (!auto()) think(false);
};
$("view").onclick = () => {
  show(
    "Kamera",
    ["Salon", "Balkon", "Tepeden"]
      .map(
        (name, i) =>
          '<button id="cam' +
          i +
          '" class="' +
          (viewIndex === i ? "prime" : "") +
          '">' +
          name +
          "</button>",
      )
      .join("") +
      "<p>Tahta dışından sürükleyerek bakış açısını değiştir. İki parmakla yakınlaştır.</p>",
  );
  for (let i = 0; i < 3; i++)
    $("cam" + i).onclick = () => {
      viewIndex = i;
      S.angle(i);
      close();
    };
};
$("undo").onclick = () => {
  cancel();
  game.undo();
  if (auto()) game.undo();
  last = game
    .history({ verbose: true })
    .filter((m) => m.captured)
    .pop();
  selected = "";
  save();
  refresh();
};
$("replay").onclick = () => {
  if (last) {
    cancel();
    movie(last, true);
  }
};
$("resume").onclick = () => {
  ({ mode, area, skill, lesson, fen } = saved);
  begin(saved.moves);
};
$("demo").onclick = () => {
  show(
    "Savaş gösterisi",
    field("piece", "Saldıran", [
      "Savaş fili",
      "Süvari",
      "Piyade",
      "Kuşatma kulesi",
      "Kraliçe",
      "Kral",
    ]) +
      field("zone", "Arena", areas, area) +
      '<button class="prime" id="go">Gösteriyi başlat</button>',
  );
  $("go").onclick = () => {
    const i = +$("piece").value,
      t = +$("zone").value;
    const sample = new Chess("7k/8/8/3p4/8/8/8/7K w - - 0 1");
    const from = ["b3", "c3", "c4", "d2", "a2", "c4"][i] as Square;
    if (i === 5) sample.remove("h1");
    sample.put({ type: "bnprqk"[i] as any, color: "w" }, from);
    const m = sample.move({ from, to: "d5" });
    close();
    demo = true;
    $("welcome").hidden = true;
    $("hud").hidden = false;
    $("history").textContent = "";
    $("arena").textContent = areas[t];
    S.configure(t, quality, labels);
    S.angle(0);
    movie(m, true, true);
  };
};
$("begin").onclick = setup;
$("home").onclick = () => {
  if (!active) return setup();
  show(
    "Oyun duraklatıldı",
    '<button id="continue">Devam et</button><button id="leave">Kaydet ve çık</button>',
  );
  $("continue").onclick = close;
  $("leave").onclick = home;
};
$("settings").onclick = settings;
$("close").onclick = close;
panel.onclose = () => {
  article.oninput = null;
  S.freeze(false);
};
document.addEventListener("pointerdown", start);
const prefs = JSON.parse(localStorage.getItem("prefs") || "null");
if (prefs) {
  ({ area, quality, anim, labels } = prefs);
  Object.assign(levels, prefs.levels);
  pieceSize = prefs.pieceSize === 1 ? 1 : 0;
  S.setSize(pieceSize === 1);
}
S.configure(area, quality, labels);
home();
$("loading").hidden = true;
if ("serviceWorker" in navigator && import.meta.env.PROD)
  navigator.serviceWorker.register("/sw.js");
