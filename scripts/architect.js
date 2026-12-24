/** v2.2.0: NET Architect (GM) – builds a NET scene: a generator fills the architecture, then every floor and every branch
 *  can be changed by hand; "Build scene" creates the scene in the folder "NET" with floor tiles (the system's floor images,
 *  in the layout of the system's own generator, which the NET window reads), floor types / DVs and the Black ICE / Demon
 *  tokens above their floors. Opened from the Scenes tab (button, right-click on the folder "NET"). */
import { MODULE, Dialog, elementOf, escapeHTML as esc } from "./support.js";

const G = 110; // grid of the system's NET templates
const FLOOR_FLAG = "netFloor";
const TYPES = { password: "Password", file: "File", control: "Control Node", ice: "Black ICE", demon: "Demon", root: "Root" };
const WITH_DV = new Set(["password", "file", "control"]);
const TEXTURE = { password: "Password", file: "File", control: "ControlNode" };
const ICE_TILES = ["Asp", "Giant", "Hellhound", "Kraken", "Liche", "Raven", "Scorpion", "Skunk", "Wisp", "Dragon", "Killer", "Sabertooth"];
const DEMON_TILES = ["Imp", "Efreet", "Balron"];
const DVS = [6, 8, 10, 12];
const ROW = (r) => String.fromCharCode(65 + r);
const rand = (n) => Math.floor(Math.random() * n);
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const isIceActor = (a) => String(a?.type) === "blackIce";
const isDemonActor = (a) => String(a?.type) === "demon";
const tileName = (actor, list) => list.find(n => new RegExp(`\\b${n}\\b`, "i").test(String(actor?.name ?? "")));
const newFloor = (type = "password", dv = 8) => ({ type, dv: WITH_DV.has(type) ? dv : null, kind: "", tokens: [], note: "" });

/** blank templates, named just "Black ICE" or "Demon", are no choice */
const isTemplate = (a) => /^\s*(black[\s-]*ice|demon)\s*$/i.test(String(a?.name ?? ""));
/** the architecture's actors: Black ICE and Demons of the Actors tab */
function netActors() {
    return Array.from(game.actors ?? []).filter(a => (isIceActor(a) || isDemonActor(a)) && !isTemplate(a)).sort((a, b) => String(a.name).localeCompare(String(b.name)));
}
const actorOf = (uuid) => (uuid ? fromUuidSync(uuid) : null);

// ---------- generator ----------
/** a random architecture: main row with Passwords in front of the branches (like the system's own NET examples),
 *  Control Nodes and Files preferably at the end of the branches, Black ICE spread over the rest, the Demon on a
 *  Control Node (never on Floor 1) or on a floor of its own, Root at the end of the main row.
 *  v2.2.3: "Floors" is the length of the main row with Root; the main row is the one longest way; the first two floors
 *  (the lobby, Core p. 211) get Files, Passwords, Skunk, Wisp or Killer as long as the numbers allow it.
 *  v2.2.1: no two Passwords and no two Black ICE of the same type in a row – several tries, the best one counts */
export function generatePlan(g) {
    const ice = netActors().filter(isIceActor), named = ice.filter(a => tileName(a, ICE_TILES));
    let demon = null;
    if (g.demon && g.demon !== "none") {
        const demons = netActors().filter(isDemonActor);
        demon = demons.find(a => new RegExp(`\\b${g.demon}\\b`, "i").test(String(a.name))) ?? (g.demon === "any" ? demons[rand(demons.length || 1)] : undefined);
        if (!demon)
            ui.notifications.warn(`NET Architect: no ${g.demon === "any" ? "Demon" : g.demon[0].toUpperCase() + g.demon.slice(1)} actor in the Actors tab – the Demon is left out.`);
    }
    g = { ...g, branches: rollBranches(g) };
    if ((g.ice === "random" || g.ice > 0) && !ice.length)
        ui.notifications.warn("NET Architect: no Black ICE actor in the Actors tab – the Black ICE floors get no token.");
    const iceActors = named.length ? named : ice;
    let best = null;
    for (let n = 0; n < 30 && !(best?.cost === 0); n++) {
        const plan = rollPlan({ ...g, ...rollContents(g, !!demon) }, iceActors, demon);
        if (!best || plan.cost < best.cost)
            best = plan;
    }
    if (best.repeats)
        ui.notifications.info("NET Architect: some Passwords or Black ICE of the same type still follow each other – fewer floors or more (different) contents avoid that.");
    return best.rows;
}
/** "random" branches like the book (Core p. 210): a d10 of 7 or more is a branch, then roll again; 18 floors at most */
function rollBranches(g) {
    if (g.branches !== "random")
        return g.branches;
    const room = g.floors < 4 ? 0 : Math.min(6, 18 - g.floors);
    let n = 0;
    while (n < room && rand(10) >= 6)
        n++;
    return n;
}
/** "random" Black ICE, Control Nodes and Files share the floors the set numbers leave free, the rest are Passwords;
 *  at least one File or Control Node when there is room */
function rollContents(g, demon) {
    const keys = ["ice", "nodes", "files"], open = keys.filter(k => g[k] === "random");
    const out = Object.fromEntries(keys.map(k => [k, open.includes(k) ? 0 : Math.max(0, Number(g[k]) || 0)]));
    const room = g.floors - (g.root ? 1 : 0) - (demon && (g.demonFloor || g.nodes === 0) ? 1 : 0);
    let left = room - out.ice - out.nodes - out.files;
    const goals = demon && !g.demonFloor && open.includes("nodes") ? ["nodes"] : open.filter(k => k !== "ice");
    if (left > 0 && goals.length && (goals.length === 1 && demon || !(out.nodes + out.files))) {
        out[goals[rand(goals.length)]]++;
        left--;
    }
    let passwords = 0;
    for (; open.length && left > 0; left--) {
        const pick = [...open, ...(passwords < Math.floor(room / 2) ? ["password"] : [])];
        const k = pick[rand(pick.length)];
        if (k === "password")
            passwords++;
        else
            out[k]++;
    }
    // floors the branches add: not only Passwords
    return { ...out, passwords, fill: open.map(k => ({ ice: "ice", nodes: "control", files: "file" })[k]) };
}
/** two neighbours that should not follow each other */
const sameKind = (a, b) => !!a && !!b && a.type === b.type && (a.type === "password" || (a.type === "ice" && iceName(a) === iceName(b)));
const inLobby = (f) => f.type === "file" || f.type === "password" || (f.type === "ice" && /\b(skunk|wisp|killer)\b/i.test(iceName(f)));
const iceName = (f) => f.kind || actorOf(f.tokens[0])?.name || "";
/** one try: { rows, cost, repeats } */
function rollPlan(g, iceActors, demon) {
    const dv = Number(g.dv) || 8;
    const contents = [...Array(Math.max(0, g.nodes)).fill("control"), ...Array(Math.max(0, g.files)).fill("file"), ...Array(Math.max(0, g.ice)).fill("ice")];
    const ownFloor = !!demon && (g.demonFloor || !(g.nodes > 0));
    if (ownFloor)
        contents.push("demon");
    const branches = Math.max(0, Math.min(6, Number(g.branches) || 0));
    // main: the floors of the main row without Root; with branches it must stay longer than the shortest possible branch
    const root = g.root ? 1 : 0;
    const main = Math.max(branches ? 4 : 3, Math.min(18, Number(g.floors) || 4)) - root;
    // branch parents: from floor 2 of the main row on; the rightmost branch takes the top row, so no branch crosses another
    const parents = [];
    for (let b = 0; b < branches; b++)
        parents.push(1 + rand(Math.max(1, main + root - 3)));
    parents.sort((a, b) => b - a);
    const rows = [{ from: null, start: 0, floors: Array.from({ length: main }, () => null) }];
    for (const col of parents)
        rows.push({ from: { row: 0, col }, start: col + 1, floors: [null] });
    // more contents than floors: longer branches, then a longer main row
    let free = rows.reduce((n, r) => n + r.floors.length, 0) - new Set(parents).size;
    for (const row of rows.slice(1)) {
        if (free >= contents.length || row.start + row.floors.length + 1 >= main + root)
            continue;
        row.floors.push(null);
        free++;
    }
    while (free < contents.length) {
        rows[0].floors.push(null);
        free++;
    }
    const setIceActor = (f) => {
        const actor = iceActors[rand(iceActors.length || 1)];
        f.kind = tileName(actor, ICE_TILES) ?? "";
        f.tokens = actor ? [actor.uuid] : [];
    };
    const make = (type) => {
        const f = newFloor(type, dv);
        if (type === "ice")
            setIceActor(f);
        if (type === "demon")
            Object.assign(f, { dv: null, kind: tileName(demon, DEMON_TILES) ?? "", tokens: [demon.uuid] });
        return f;
    };
    for (const col of parents)
        rows[0].floors[col] = make("password");
    const spots = rows.flatMap((row, r) => row.floors.map((f, i) => (f ? null : { r, i }))).filter(Boolean);
    const pool = shuffle([...contents, ...Array.from({ length: spots.length - contents.length }, (_, k) => (k < g.passwords || !g.fill?.length ? "password" : g.fill[rand(g.fill.length)]))].map(make));
    for (const s of spots)
        rows[s.r].floors[s.i] = pool.pop();
    if (demon && !ownFloor) {
        const nodes = spots.map(s => rows[s.r].floors[s.i]).filter(f => f.type === "control");
        nodes[rand(nodes.length)].tokens.push(demon.uuid);
    }
    // the goals of the run: the end of every branch and the main row's last free floor
    const last = spots.filter(s => s.r === 0).sort((a, b) => b.i - a.i)[0];
    const goals = [...rows.slice(1).map((row, k) => ({ r: k + 1, i: row.floors.length - 1 })), ...(last ? [last] : [])];
    const repeats = () => rows.reduce((n, row) => n + row.floors.filter((f, i) => sameKind(f, i ? row.floors[i - 1] : row.from && rows[0].floors[row.from.col])).length, 0);
    const cost = () => repeats() * 10
        + goals.filter(s => !["control", "file"].includes(rows[s.r].floors[s.i].type)).length
        + rows[0].floors.slice(0, 2).filter(f => !inLobby(f)).length * 3
        + (rows[0].floors[0].tokens.some(u => isDemonActor(actorOf(u))) ? 1000 : 0);
    // swap floors (or the type of a Black ICE) as long as it does not get worse
    const least = Math.max(0, goals.length - Math.max(0, g.nodes) - Math.max(0, g.files));
    let now = cost();
    for (let n = 0; n < 400 && now > least && spots.length; n++) {
        const a = spots[rand(spots.length)], b = spots[rand(spots.length)], fa = rows[a.r].floors[a.i], fb = rows[b.r].floors[b.i];
        const keep = { kind: fa.kind, tokens: fa.tokens }, recast = fa.type === "ice" && iceActors.length > 1 && rand(3) === 0;
        if (recast)
            setIceActor(fa);
        else
            [rows[a.r].floors[a.i], rows[b.r].floors[b.i]] = [fb, fa];
        const next = cost();
        if (next <= now)
            now = next;
        else if (recast)
            Object.assign(fa, keep);
        else
            [rows[a.r].floors[a.i], rows[b.r].floors[b.i]] = [fa, fb];
    }
    if (g.root)
        rows[0].floors.push(newFloor("root"));
    rows.forEach((row, r) => { row.line = r; });
    return { rows, cost: now - least, repeats: repeats() };
}

// ---------- moving floors ----------
// plan.rows: the main row first, then the branches – each a chain of floors { from: { row, col }, start, line, floors }.
// v2.2.2: "line" is the row on screen and in the scene; several separate branches can share one line.
// A branch starts behind the nearest floor above, one column to its left – that is also how the NET window reads the scene.
const labelOf = (row, i) => `${ROW(row.line)}${row.start + i + 1}`;
const fromLabel = (p, row) => `${ROW(p.rows[row.from.row].line)}${row.from.col + 1}`;
const lastLine = (p) => Math.max(...p.rows.map(row => row.line));
const covers = (row, col) => col >= row.start && col < row.start + row.floors.length;
/** branch row → the floor it starts behind */
const parentsOf = (p) => new Map(p.rows.filter(row => row.from).map(row => [row, p.rows[row.from.row]?.floors[row.from.col - p.rows[row.from.row].start]]));
/** every row that hangs on a floor, directly or through other branches */
function rowsOn(p, f, parents) {
    const out = new Set();
    let grew = true;
    while (grew) {
        grew = false;
        for (const row of p.rows) {
            const pf = parents.get(row);
            if (pf && !out.has(row) && (pf === f || [...out].some(x => x.floors.includes(pf)))) {
                out.add(row);
                grew = true;
            }
        }
    }
    return out;
}
/** positions after a change: empty branches go, every branch starts behind its floor */
function relink(p, parents) {
    const rest = p.rows.filter((row, k) => k === 0 || row.floors.length), done = [rest.shift()];
    const home = (row) => done.findIndex(x => x.floors.includes(parents.get(row)));
    while (rest.length) {
        const i = rest.findIndex(row => home(row) >= 0);
        if (i < 0)
            break;
        const [row] = rest.splice(i, 1), k = home(row), col = done[k].start + done[k].floors.indexOf(parents.get(row));
        row.from = { row: k, col };
        row.start = col + 1;
        done.push(row);
    }
    p.rows = done;
}
/** what the scene could not show: branches that touch or overlap on a line, stand above their floor, or whose way
 *  down runs through another floor */
function conflicts(p) {
    let n = 0;
    p.rows.forEach((row, k) => {
        if (!k)
            return;
        const up = p.rows[row.from.row].line;
        if (row.line <= up)
            n++;
        for (const other of p.rows) {
            if (other === row)
                continue;
            if (other.line === row.line && other.start <= row.start && row.start <= other.start + other.floors.length && (other.start < row.start || p.rows.indexOf(other) < k))
                n++;
            if (other.line > up && other.line < row.line && covers(other, row.from.col))
                n++;
        }
    });
    return n;
}
function packLines(p) {
    const used = [...new Set(p.rows.map(row => row.line))].sort((a, b) => a - b);
    for (const row of p.rows)
        row.line = used.indexOf(row.line);
}
/** move branches to other lines until the scene can show everything; "keep" (the floor just dropped) stays if possible */
function settle(p, keep) {
    packLines(p);
    for (let n = 0, now = conflicts(p); now && n < 40; n++) {
        const lines = p.rows.map(row => row.line), top = lastLine(p);
        let best = null;
        const attempt = (cost) => {
            const c = conflicts(p);
            if (c < now && (!best || c * 1000 + cost < best.cost))
                best = { cost: c * 1000 + cost, c, lines: p.rows.map(row => row.line) };
            p.rows.forEach((row, k) => { row.line = lines[k]; });
        };
        p.rows.forEach((row, k) => {
            if (!k)
                return;
            const extra = row === keep ? 50 : 0;
            for (let line = 1; line <= top + 1; line++) {
                row.line = line;
                attempt(extra + Math.abs(line - lines[k]) * 2);
                // a line of its own in between
                p.rows.forEach((x, j) => { x.line = j === k ? line : lines[j] >= line ? lines[j] + 1 : lines[j]; });
                attempt(extra + Math.abs(line - lines[k]) * 2 + 1);
            }
        });
        if (!best) {
            // every branch on a line of its own, the rightmost first – this always works
            let line = 0;
            const put = (k) => {
                p.rows[k].line = line++;
                p.rows.map((row, j) => j).filter(j => p.rows[j].from?.row === k).sort((a, b) => p.rows[b].from.col - p.rows[a].from.col).forEach(put);
            };
            put(0);
            break;
        }
        p.rows.forEach((row, k) => { row.line = best.lines[k]; });
        now = best.c;
    }
    packLines(p);
}
// v2.2.3: the rules of building an architecture (Core p. 210, 218)
const EARLY = "no branch before the second floor of the main row (Core p. 210)";
const startsEarly = (p) => p.rows.some(row => row.from && row.from.row === 0 && row.from.col < 1);
const hasDemon = (f) => f.type === "demon" || f.tokens.some(u => isDemonActor(actorOf(u)));
const allFloors = (p) => p.rows.flatMap(row => row.floors);
/** one Demon per six floors – a smaller architecture may have one, too */
const demonLimit = (p) => Math.max(1, Math.ceil(allFloors(p).length / 6));
const ROOT = "Root is always the end of the longest way";
const rootOf = (p) => allFloors(p).find(f => f.type === "root");
/** Root goes to the end of the longest way (measured without Root; of two equally long ones it keeps its own);
 *  returns "" or the reason why not */
function seatRoot(p) {
    const f = rootOf(p), row = f && p.rows.find(x => x.floors.includes(f));
    if (!f || allFloors(p).length < 2)
        return "";
    const parents = parentsOf(p);
    if (rowsOn(p, f, parents).size)
        return `${ROOT}, no branch starts behind it`;
    // a branch with nothing but Root belongs to the way it starts from
    const home = row.floors.length > 1 ? row : p.rows.find(x => x.floors.includes(parents.get(row)));
    if (!home)
        return ROOT;
    row.floors.splice(row.floors.indexOf(f), 1);
    relink(p, parents);
    const depth = (x) => x.start + x.floors.length, deepest = Math.max(...p.rows.map(depth)), ends = p.rows.filter(x => depth(x) === deepest);
    const seat = ends.includes(home) ? home : ends[0];
    seat.floors.push(f);
    relink(p, parents);
    settle(p);
    return "";
}
/** Root may be set by hand at the end of a longest way, as long as there is none */
const rootFits = (p, row, i) => !rootOf(p) && i === row.floors.length - 1 && row.start + row.floors.length === Math.max(...p.rows.map(x => x.start + x.floors.length));
/** try a change on a copy: takes it over only when the rules allow it; returns "" or the reason */
function tryChange(p, change) {
    const test = copyOf(p), ids = new Map(allFloors(p).map((x, k) => [x, k]));
    const reason = change(test) || seatRoot(test) || (startsEarly(test) ? EARLY : "") || (shapeOf(test, ids) === shapeOf(p, ids) ? ROOT : "");
    if (!reason)
        p.rows = test.rows;
    return reason;
}
/** what keeps the scene from being built */
export function blockersOf(p) {
    const out = [], n = allFloors(p).length, depths = p.rows.map(row => row.start + row.floors.length), deepest = Math.max(...depths);
    if (startsEarly(p))
        out.push(`Not allowed: ${EARLY}.`);
    if (n < 3 || n > 18)
        out.push(`${n} floor${n === 1 ? "" : "s"} – an architecture has 3 to 18 (Core p. 210).`);
    if (depths.filter(d => d === deepest).length > 1)
        out.push(`${p.rows.filter((row, k) => depths[k] === deepest).map(row => labelOf(row, row.floors.length - 1)).join(" and ")} end equally deep – one way must be the longest (Core p. 210).`);
    const demons = p.rows.reduce((k, row) => k + row.floors.filter(hasDemon).length, 0);
    if (demons > demonLimit(p))
        out.push(`${demons} Demons on ${n} floors – at most one per six floors (Core p. 218).`);
    p.rows.forEach(row => row.floors.forEach((f, i) => {
        if (f.tokens.filter(u => isDemonActor(actorOf(u))).length > 1)
            out.push(`${labelOf(row, i)}: only one Demon per floor (Core p. 218).`);
        if (f.tokens.filter(u => isIceActor(actorOf(u))).length > 3)
            out.push(`${labelOf(row, i)}: at most three Black ICE per floor (Core p. 218).`);
    }));
    return out;
}
/** floor (fr, fi) in front of floor ti of row tr; branches stay on their floor; returns "" or the reason why not */
function insertAt(p, fr, fi, tr, ti) {
    const src = p.rows[fr], f = src.floors[fi], dst = p.rows[tr];
    if (fr === 0 && tr !== 0 && src.floors.length === 1)
        return "the main row needs at least one floor";
    const parents = parentsOf(p);
    if (rowsOn(p, f, parents).has(dst))
        return "a floor cannot move into a branch that starts behind it";
    src.floors.splice(fi, 1);
    dst.floors.splice(fr === tr && ti > fi ? ti - 1 : ti, 0, f);
    relink(p, parents);
    settle(p, p.rows.find(row => row.floors.includes(f)));
    return "";
}
/** floor (fr, fi) goes to a free cell (line, level; 0 = main row / first column); returns its row, null when not possible.
 *  A neighbour on the left takes it on, otherwise it starts a branch there; a neighbour on the right follows it. */
function placeAt(p, fr, fi, line, level) {
    const src = p.rows[fr], f = src?.floors[fi];
    if (!f || (fr === 0 && src.floors.length === 1))
        return null;
    const parents = parentsOf(p), own = rowsOn(p, f, parents), kept = p.rows.filter(row => own.has(row));
    src.floors.splice(fi, 1);
    p.rows = p.rows.filter(row => !own.has(row));
    relink(p, parents);
    const at = (col) => p.rows.find(row => row.line === line && covers(row, col));
    let seat = null;
    if (line === 0) {
        seat = p.rows[0];
        seat.floors.push(f);
    }
    // no floor to start from there: the nearest column that has one (a branch starts behind the second floor at the earliest)
    const tries = [level, ...Array.from({ length: 60 }, (_, k) => [level - k - 1, level + k + 1]).flat()].filter(col => col >= 2);
    for (const col of seat ? [] : tries) {
        const here = at(col), left = at(col - 1), right = at(col + 1);
        if (here) {
            if (col !== level)
                continue;
            here.floors.splice(col - here.start, 0, f);
            seat = here;
        }
        else if (left) {
            left.floors.push(f, ...(right?.floors ?? []));
            p.rows = p.rows.filter(row => row !== right);
            seat = left;
        }
        else {
            const above = p.rows.filter(row => row.line < line && covers(row, col - 1)).sort((a, b) => b.line - a.line)[0];
            if (!above || above.floors[col - 1 - above.start].type === "root")
                continue;
            seat = right ?? { from: null, start: 0, line, floors: [] };
            seat.floors.unshift(f);
            parents.set(seat, above.floors[col - 1 - above.start]);
            if (!right)
                p.rows.push(seat);
        }
        break;
    }
    if (!seat)
        return null;
    p.rows.push(...kept);
    relink(p, parents);
    settle(p, seat);
    return seat;
}
/** to see whether a move changes anything */
const shapeOf = (p, ids) => p.rows.map(row => `${row.line}/${row.start}:${row.floors.map(f => ids.get(f)).join(",")}`).sort().join("|");
const copyOf = (p) => ({ rows: p.rows.map(row => ({ ...row, from: row.from && { ...row.from }, floors: [...row.floors] })) });

// ---------- layout (the system's generator: floors 3×3, arrows 1×1, 4 grid units apart) ----------
const floorX = (level) => G * (2 + 4 * level);
const rowY = (r) => G * (2 + 4 * r);
function textureOf(f, dir, ext) {
    let name = "Root";
    if (WITH_DV.has(f.type))
        name = TEXTURE[f.type] + (DVS.includes(Number(f.dv)) ? `DV${Number(f.dv)}` : "");
    else if (f.type === "ice")
        name = ICE_TILES.includes(f.kind) ? f.kind : "BlackIce";
    else if (f.type === "demon")
        name = DEMON_TILES.includes(f.kind) ? f.kind : "Demon";
    return `${dir}/${name}.${ext}`;
}
/** positions of the tokens above a floor: one in the middle, otherwise side by side, three per row */
const tokenSpots = (n) => Array.from({ length: n }, (_, k) => ({ dx: n === 1 ? 1 : n === 2 ? (k % 2) * 2 : k % 3, dy: 1 + Math.floor(k / 3) }));
export function layoutOf(plan) {
    const animated = !!plan.animated, dir = `systems/${game.system.id}/tiles/netarch/${animated ? "WebM" : "WebP"}`, ext = animated ? "webm" : "webp";
    const arrow = (x, y, rotation = 0) => ({ texture: { src: `${dir}/Arrow.${ext}` }, x, y, width: G, height: G, rotation, hidden: false, locked: true });
    const tiles = [], tokens = [], notes = [], used = new Set();
    const addArrow = (x, y, rotation) => { const key = `${x},${y}`; if (!used.has(key)) { used.add(key); tiles.push(arrow(x, y, rotation)); } };
    let levels = 0;
    // from the top: where two ways meet, the arrow into the upper branch counts
    for (const row of [...plan.rows].sort((a, b) => a.line - b.line)) {
        const r = row.line;
        row.floors.forEach((f, i) => {
            const level = row.start + i, x = floorX(level), y = rowY(r);
            levels = Math.max(levels, level + 1);
            tiles.push({ texture: { src: textureOf(f, dir, ext) }, x, y, width: 3 * G, height: 3 * G, rotation: 0, hidden: false, locked: true,
                flags: { [MODULE]: { [FLOOR_FLAG]: { type: f.type === "root" ? "empty" : f.type, dv: WITH_DV.has(f.type) && Number.isFinite(Number(f.dv)) && f.dv !== null ? Number(f.dv) : null } } } });
            addArrow(G * (1 + 4 * level), G * (3 + 4 * r));
            tokenSpots(f.tokens.length).forEach((s, k) => tokens.push({ uuid: f.tokens[k], x: x + s.dx * G, y: y - s.dy * G }));
            if (f.note?.trim())
                notes.push({ x, y, text: f.note.trim() });
        });
        // a branch: down from the middle of its parent floor, then right into its first floor
        if (row.from) {
            const c = row.from.col, ax = G * (4 * c + 3);
            for (let gy = 4 * plan.rows[row.from.row].line + 5; gy <= 4 * r + 2; gy++)
                addArrow(ax, G * gy, 90);
            addArrow(G * (4 * c + 3), G * (3 + 4 * r));
            addArrow(G * (4 * c + 4), G * (3 + 4 * r));
        }
    }
    return { tiles, tokens, notes, width: Math.max(3840, G * (4 * levels + 3)), height: Math.max(2160, G * (4 * (lastLine(plan) + 1) + 1)) };
}

// ---------- rule hints (Core / Going Quiet as summarised in the rules journal) ----------
export function hintsOf(plan) {
    const out = [], all = plan.rows.flatMap((row, r) => row.floors.map((f, i) => ({ f, label: labelOf(row, i), first: r === 0 && i === 0 })));
    for (const { f, label, first } of all) {
        if (first && hasDemon(f))
            out.push(`${label}: better no Demon on Floor 1.`);
        if (f.tokens.some(u => !actorOf(u)))
            out.push(`${label}: a token's actor no longer exists.`);
        if (WITH_DV.has(f.type) && !Number.isFinite(Number(f.dv ?? NaN)))
            out.push(`${label}: no DV.`);
    }
    return out;
}

// ---------- building the scene ----------
function netFolder(preferred) {
    const folder = preferred ? game.folders?.get(preferred) : null;
    if (folder)
        return folder;
    return Array.from(game.folders ?? []).find(f => f.type === "Scene" && /^net$/i.test(String(f.name)) && !f.folder);
}
async function templateScene(animated) {
    const pack = game.packs?.get(`${game.system.id}.other_scenes`);
    const name = animated ? "Netarch Template - Animated" : "Netarch Template";
    try {
        const index = await pack?.getIndex();
        const entry = index?.find(e => e.name === name);
        const doc = entry ? await pack.getDocument(entry._id) : null;
        if (doc) {
            const data = doc.toObject();
            delete data._id;
            for (const key of ["tiles", "tokens", "drawings", "notes", "walls", "lights", "sounds", "regions", "templates"])
                data[key] = [];
            return data;
        }
    }
    catch (error) {
        console.warn(MODULE, "NET template scene", error);
    }
    return { grid: { size: G, type: 1, distance: 8, units: "bit", alpha: 0.2 }, padding: 0, backgroundColor: "#000000",
        background: { src: `systems/${game.system.id}/tiles/netarch/${animated ? "S0L-BlankNetMap-VTT.webm" : "S0L-BlankNetMap-4k.jpg"}` }, tokenVision: false };
}
/** v2.8.0: the background of the scene: the default one of the Game Settings, the system's NET map or an own image / video */
const defaultBackground = () => String(game.settings.get(MODULE, "netArchBackground") ?? "").trim();
const backgroundOf = (plan) => plan.background === "custom" ? String(plan.backgroundSrc ?? "").trim() : plan.background === "system" ? "" : defaultBackground();
/** Foundry stretches a background to the scene: the scene grows to the shape of the picture, so nothing gets distorted */
async function ownBackground(src, layout) {
    const texture = await foundry.canvas.loadTexture(src);
    if (!texture?.width || !texture?.height)
        throw new Error(`the background "${src}" cannot be loaded – choose another one`);
    const ratio = texture.width / texture.height;
    return { width: Math.max(layout.width, Math.round(layout.height * ratio)), height: Math.max(layout.height, Math.round(layout.width / ratio)) };
}
export async function buildScene(plan, folderId) {
    if (!game.user?.isGM)
        return;
    if (!plan.rows[0]?.floors.length)
        return void ui.notifications.warn("NET Architect: the architecture has no floor.");
    const [blocked] = blockersOf(plan);
    if (blocked)
        return void ui.notifications.warn(`NET Architect: ${blocked}`);
    const layout = layoutOf(plan), background = backgroundOf(plan);
    if (!background && plan.background === "custom")
        return void ui.notifications.warn("NET Architect: choose an image or video for the background first.");
    const size = background ? await ownBackground(background, layout) : { width: layout.width, height: layout.height };
    let folder = netFolder(folderId);
    if (!folder)
        folder = await Folder.create({ name: "NET", type: "Scene" });
    let name = String(plan.name ?? "").trim() || "NET Architecture";
    for (let n = 2; game.scenes?.some(s => s.name === name); n++)
        name = `${String(plan.name ?? "").trim() || "NET Architecture"} (${n})`;
    const data = await templateScene(plan.animated);
    Object.assign(data, { name, folder: folder?.id ?? null, ...size, navigation: false });
    if (background) {
        data.background = { src: background };
        data.foreground = null;
        delete data.thumb; // Foundry makes a new one
    }
    const scene = await Scene.create(data);
    if (!scene)
        return;
    try {
        await fillScene(scene, layout);
    }
    catch (error) {
        throw new Error(`the scene "${name}" is incomplete, delete it and build again – ${error.message}`, { cause: error });
    }
    const floors = plan.rows.reduce((n, r) => n + r.floors.length, 0), count = scene.tokens.size;
    ui.notifications.info(`NET Architect: "${name}" built – ${floors} floors, ${count} token${count === 1 ? "" : "s"} (hidden from players)${folder ? ` in the folder "${folder.name}"` : ""}.`);
    return scene;
}
const NOTE = { x: 10, width: 3 * G - 20, top: 12, icon: 96, bottom: 226, max: 44, min: 14 };
/** v2.5.0: a GM note as large as the floor's name, smaller only when the text is long; it stays above the name and, as long
 *  as there is room, below the icon in the corner. The line breaks are fixed, so scene and NET window look the same */
export function fitNote(text) {
    const ctx = document.createElement("canvas").getContext("2d"), words = String(text).trim().split(/\s+/);
    const linesAt = (size, force) => {
        ctx.font = `${size}px "${CONFIG.defaultFontFamily ?? "Signika"}"`;
        const wide = (s) => ctx.measureText(s).width + 6 > NOTE.width, lines = [""];
        for (let word of words) {
            const next = lines.at(-1) ? `${lines.at(-1)} ${word}` : word;
            if (!wide(next)) {
                lines[lines.length - 1] = next;
                continue;
            }
            if (wide(word) && !force)
                return null;   // a long word is only cut once the text would get too small
            if (lines.at(-1))
                lines.push("");
            while (wide(word)) {
                let k = word.length - 1;
                while (k > 1 && wide(word.slice(0, k)))
                    k--;
                lines[lines.length - 1] = word.slice(0, k);
                lines.push("");
                word = word.slice(k);
            }
            lines[lines.length - 1] = word;
        }
        return lines;
    };
    const fitIn = (top, from, to) => {
        for (let size = from; size >= to; size -= 2) {
            const lines = linesAt(size, size < 30), height = Math.ceil((lines?.length ?? 0) * size * 1.25) + 8, room = NOTE.bottom - top;
            if (lines && (height <= room || size <= NOTE.min))
                return { text: lines.join("\n"), size, y: top + Math.max(0, Math.round((room - height) / 2)), height: Math.min(height, room) };
        }
        return null;
    };
    return fitIn(NOTE.icon, NOTE.max, 32) ?? fitIn(NOTE.top, NOTE.max, NOTE.min);
}
/** floors, tokens and notes; the scene is viewed before the tokens come, as Foundry counts the numbers in their names
 *  ("Wisp (1)") in the viewed scene and fails without one */
async function fillScene(scene, layout) {
    await scene.createEmbeddedDocuments("Tile", layout.tiles);
    await scene.view();
    for (const t of layout.tokens) {
        const actor = await fromUuid(t.uuid).catch(() => null);
        if (!actor)
            continue;
        const place = { x: t.x, y: t.y, hidden: true };
        const obj = canvas.scene ? (await actor.getTokenDocument(place)).toObject() : { ...actor.prototypeToken.toObject(), actorId: actor.id, ...place };
        delete obj._id;
        await scene.createEmbeddedDocuments("Token", [obj]);   // one by one: the next number counts this token
    }
    if (layout.notes.length)
        await scene.createEmbeddedDocuments("Drawing", layout.notes.map(n => ({ n, fit: fitNote(n.text) })).map(({ n, fit }) => ({ x: n.x + NOTE.x, y: n.y + fit.y,
            shape: { type: "r", width: NOTE.width, height: fit.height }, text: fit.text, fontSize: fit.size, textColor: "#ffffff", fillType: 1, fillColor: "#000000", fillAlpha: 0.75, strokeAlpha: 0, hidden: true, locked: true })));
}

// ---------- name ----------
const NAME_MAX = 31; // fits into one line of the Scenes tab
/** v2.4.0: what is inside, e.g. "DV8 6F2B 1File 2CN Wis Hel Imp": DV ("DV6-10" when mixed), floors
 *  of the longest way and number of branches, Files, Control Nodes, Black ICE, Demons.
 *  Too long: three letters per name, then only the number of Black ICE */
export function autoName(plan) {
    const floors = plan.rows.flatMap(r => r.floors), count = (type) => floors.filter(f => f.type === type).length;
    const names = (test, type, none) => floors.flatMap(f => {
        const own = f.tokens.map(actorOf).filter(a => a && test(a)).map(a => String(a.name).trim());
        return own.length ? own : f.type === type ? [f.kind || none] : [];
    });
    const ice = names(isIceActor, "ice", "ICE"), demons = names(isDemonActor, "demon", "Demon");
    const short = (n) => n.slice(0, 3).trim();
    const group = (list) => {
        const n = new Map();
        for (const x of list)
            n.set(x, (n.get(x) ?? 0) + 1);
        return [...n].map(([x, k]) => (k > 1 ? k : "") + x);
    };
    const dvs = floors.filter(f => WITH_DV.has(f.type) && Number(f.dv)).map(f => Number(f.dv)), low = Math.min(...dvs), high = Math.max(...dvs);
    const start = [dvs.length ? `DV${low}${high > low ? `-${high}` : ""}` : "", `${Math.max(...plan.rows.map(r => r.start + r.floors.length))}F${plan.rows.length > 1 ? `${plan.rows.length - 1}B` : ""}`, count("file") ? `${count("file")}File` : "", count("control") ? `${count("control")}CN` : ""];
    const join = (i, d) => [...start, ...i, ...d].filter(Boolean).join(" ");
    const all = ice.length ? [`${ice.length}ICE`] : [], iceShort = group(ice.map(short)), demonShort = group(demons.map(short));
    const tries = [join(group(ice), group(demons)), join(iceShort, group(demons)), join(iceShort, demonShort), join(all, group(demons)), join(all, demonShort)];
    return tries.find(t => t.length <= NAME_MAX) ?? tries.at(-1);
}

// ---------- info card ----------
const ICE_CLASS = { antipersonnel: "Anti-Personnel Black ICE", antiprogram: "Anti-Program Black ICE" };
async function infoHTML(actor) {
    const sys = actor.system ?? {}, s = sys.stats ?? {}, demon = isDemonActor(actor);
    const rez = s.rez?.value === s.rez?.max ? s.rez?.max : `${s.rez?.value}/${s.rez?.max}`;
    const stats = demon ? [["REZ", rez], ["Interface", s.interface], ["NET Actions", s.actions], ["Combat No.", s.combatNumber]]
        : [["PER", s.per], ["SPD", s.spd], ["ATK", s.atk], ["DEF", s.def], ["REZ", rez]];
    const editor = foundry.applications.ux.TextEditor.implementation;
    const notes = String(sys.notes ?? "").trim() ? await editor.enrichHTML(sys.notes, { secrets: true, relativeTo: actor }) : "";
    return `<header><img src="${esc(actor.img ?? "")}" alt=""><div><strong>${esc(actor.name)}</strong><small>${demon ? "Demon" : ICE_CLASS[sys.class] ?? "Black ICE"}${!demon && Number(sys.cost) ? ` · ${Number(sys.cost)} eb` : ""}</small></div></header>
      <div class="cprnet-arch-info-stats">${stats.map(([k, v]) => `<div><small>${k}</small><b>${esc(String(v ?? "–"))}</b></div>`).join("")}</div>
      ${notes ? `<div class="cprnet-arch-info-notes">${notes}</div>` : ""}`;
}

// ---------- window ----------
const DEFAULTS = { floors: 4, branches: "random", ice: "random", nodes: "random", files: "random", demon: "none", root: true, demonFloor: false };
export class NetArchitect extends foundry.applications.api.ApplicationV2 {
    plan;
    gen = { ...DEFAULTS };
    custom = new Set(); // numbers typed in by hand ("Custom…")
    sel = { row: 0, i: 0 };
    marked = ""; // the drop marker on screen
    afterDrag = null; // redraws once the drag is over
    dragging = null; // the floor being dragged { row, i }
    menu = false; // the floor menu is open on the selected floor
    sub = null;   // its open list: "ice" | "demon"
    folderId;
    constructor(folderId) {
        super({});
        this.folderId = folderId;
        this.plan = { name: "", autoName: true, dv: 8, animated: true, background: "default", backgroundSrc: "", rows: [] };
        this.plan.rows = generatePlan({ ...this.gen, dv: this.plan.dv });
    }
    static DEFAULT_OPTIONS = {
        id: "cprnet-architect",
        classes: ["cprnet-architect", "themed", "theme-dark"],
        window: { title: "NET Architect", icon: "fa-solid fa-network-wired", resizable: true, minimizable: true },
        position: { width: 1140, height: 640 },
    };
    get floor() { return this.plan.rows[this.sel.row]?.floors[this.sel.i]; }
    async _renderHTML() {
        const root = document.createElement("div");
        root.className = "cprnet-arch-body";
        root.innerHTML = this.bodyHTML();
        return root;
    }
    _replaceHTML(root, content) {
        const grid = content.querySelector(".cprnet-arch-grid"), scroll = grid ? [grid.scrollLeft, grid.scrollTop] : null;
        content.replaceChildren(root);
        if (scroll) {
            const now = content.querySelector(".cprnet-arch-grid");
            if (now)
                [now.scrollLeft, now.scrollTop] = scroll;
        }
    }
    async _onFirstRender(context, options) {
        await super._onFirstRender(context, options);
        const el = this.element;
        el.addEventListener("click", event => this.onClick(event));
        el.addEventListener("change", event => this.onChange(event));
        el.addEventListener("input", event => {
            if (event.target.dataset?.plan !== "name")
                return;
            this.plan.autoName = false;   // typing a name switches "Auto Name" off at once
            this.plan.name = event.target.value;
            el.querySelector('[data-plan="autoName"]').checked = false;
        });
        el.addEventListener("contextmenu", event => this.onContext(event));
        el.addEventListener("dblclick", event => this.onDoubleClick(event));
        el.addEventListener("mouseover", event => {
            const btn = event.target.closest('[data-arch="ice"][data-uuid], [data-arch="demon"][data-uuid]');
            if (btn !== this.infoFor)
                void this.showInfo(btn);
        });
        el.addEventListener("mouseleave", () => void this.showInfo(null));
        el.addEventListener("dragstart", event => this.onDragStart(event));
        el.addEventListener("dragover", event => this.onDragOver(event));
        el.addEventListener("dragleave", event => { if (!el.contains(event.relatedTarget)) this.markDrop(null); });
        el.addEventListener("dragend", () => { this.dragging = null; this.markDrop(null); el.querySelector(".is-dragging")?.classList.remove("is-dragging"); this.afterDrag?.(); });
        el.addEventListener("drop", event => this.onDrop(event));
        el.addEventListener("keydown", event => { if (event.key === "Escape" && this.menu) { event.stopPropagation(); this.closeMenu(); } });
    }
    async _onRender(context, options) {
        await super._onRender(context, options);
        void this.showInfo(null);
        this.placeMenu();
    }
    _onClose(options) {
        super._onClose(options);
        void this.showInfo(null);
    }
    /** v2.4.0: double-click a floor: the sheet of its Black ICE / Demon */
    onDoubleClick(event) {
        const cell = event.target.closest(".cprnet-arch-floor"), f = this.plan.rows[cell?.dataset.row]?.floors[cell?.dataset.i];
        for (const uuid of new Set(f?.tokens ?? []))
            actorOf(uuid)?.sheet?.render(true);
    }
    /** v2.4.0: the card next to the open list of Black ICE / Demons: everything from the sheet of the one under the mouse */
    async showInfo(btn) {
        this.infoFor = btn ?? null;
        const actor = actorOf(btn?.dataset.uuid);
        const html = actor ? await infoHTML(actor) : "";
        if (this.infoFor !== (btn ?? null))
            return;   // the mouse has moved on meanwhile
        this.info?.remove();
        this.info = null;
        const menu = btn?.closest(".cprnet-arch-menu");
        if (!html || !menu?.isConnected)
            return;
        const doc = menu.ownerDocument, view = doc.defaultView, card = this.info = doc.createElement("div");
        card.className = "cprnet-arch-info";
        card.innerHTML = html;
        doc.body.append(card);
        const m = menu.getBoundingClientRect(), b = btn.getBoundingClientRect(), gap = 8;
        const right = m.right + gap, left = right + card.offsetWidth <= view.innerWidth - 4 ? right : Math.max(4, m.left - gap - card.offsetWidth);
        card.style.left = `${left}px`;
        card.style.top = `${Math.max(4, Math.min(b.top, view.innerHeight - card.offsetHeight - 4))}px`;
    }
    /** the floor menu next to its floor – right of it, or left when there is no room, always inside the window */
    placeMenu() {
        const main = this.element?.querySelector(".cprnet-arch-main"), menu = main?.querySelector(".cprnet-arch-menu");
        const cell = main?.querySelector(`.cprnet-arch-floor[data-row="${this.sel.row}"][data-i="${this.sel.i}"]`);
        if (!main || !menu || !cell)
            return;
        cell.scrollIntoView({ block: "nearest", inline: "nearest" });
        const m = main.getBoundingClientRect(), c = cell.getBoundingClientRect(), w = menu.offsetWidth, h = menu.offsetHeight;
        let left = c.right - m.left + 6;
        if (left + w > m.width - 4)
            left = Math.max(4, c.left - m.left - w - 6);
        menu.style.left = `${left}px`;
        menu.style.top = `${Math.max(4, Math.min(c.top - m.top, m.height - h - 4))}px`;
    }
    closeMenu() {
        this.menu = false;
        this.sub = null;
        this.render();
    }
    bodyHTML() {
        const g = this.gen, p = this.plan;
        if (p.autoName)
            p.name = autoName(p);
        const num = (key, label, min, max, title = "") => `<label${title ? ` title="${title}"` : ""}>${label} <input type="number" data-gen="${key}" value="${g[key]}" min="${min}" max="${max}" step="1"></label>`;
        const pick = (key, label, max) => this.custom.has(key) ? num(key, label, 0, max, "Empty: back to Random")
            : `<label>${label} <select data-gen="${key}">${[["random", "Random"], ...[0, 1, 2, 3, 4].map(n => [n, n]), ["custom", "Custom…"]].map(([v, l]) => `<option value="${v}" ${g[key] === v ? "selected" : ""}>${l}</option>`).join("")}</select></label>`;
        const demonOpts = [["none", "No Demon"], ["imp", "Imp"], ["efreet", "Efreet"], ["balron", "Balron"], ["any", "Any Demon"]]
            .map(([v, l]) => `<option value="${v}" ${g.demon === v ? "selected" : ""}>${l}</option>`).join("");
        const head = `<section class="cprnet-arch-head">
        <label class="cprnet-arch-name">Name <input type="text" data-plan="name" value="${esc(p.name)}" title="${esc(p.name)}"></label>
        <label class="cprnet-arch-check" title="Names the architecture after its contents: DV, F = floors of the longest way, B = branches, File, CN = Control Nodes, Black ICE, Demons. Only the GM sees this name."><input type="checkbox" data-plan="autoName" ${p.autoName ? "checked" : ""}> Auto Name</label>
        <label>Difficulty <select data-plan="dv" title="Sets the DV of every Password, File and Control Node">${DVS.map(d => `<option value="${d}" ${p.dv === d ? "selected" : ""}>DV ${d}</option>`).join("")}</select></label>
        <label class="cprnet-arch-check"><input type="checkbox" data-plan="animated" ${p.animated ? "checked" : ""}> animated</label>
        ${this.backgroundHTML()}
      </section>
      <section class="cprnet-arch-gen">
        ${num("floors", "Floors", 3, 18, "Length of the main row, Root included – branches come on top")}${pick("branches", "Branches", 6)}${pick("ice", "Black ICE", 12)}${pick("nodes", "Control Nodes", 12)}${pick("files", "Files", 12)}
        <label><select data-gen="demon">${demonOpts}</select></label>
        <label class="cprnet-arch-check"><input type="checkbox" data-gen="root" ${g.root ? "checked" : ""}> Root</label>
        <label class="cprnet-arch-check" title="On: the Demon always gets a floor of its own. Off: it sits on a Control Node when there is one."><input type="checkbox" data-gen="demonFloor" ${g.demonFloor ? "checked" : ""}> Demon floor</label>
        <button type="button" data-arch="generate" title="Roll a new architecture – replaces the current one"><i class="fas fa-dice-d10"></i> Generate</button>
      </section>`;
        const stops = blockersOf(p), hints = [...stops, ...hintsOf(p)];
        const foot = `<footer class="cprnet-arch-foot">
        <span class="cprnet-arch-hints ${stops.length ? "has-stops" : hints.length ? "has-hints" : ""}" title="${esc(hints.join("\n"))}">${hints.length ? `<i class="fas fa-${stops.length ? "ban" : "triangle-exclamation"}"></i> ${esc(hints[0])}${hints.length > 1 ? ` (+${hints.length - 1})` : ""}` : `<i class="fas fa-check"></i> No rule hints`}</span>
        <button type="button" data-arch="build" ${stops.length ? `disabled title="${esc(stops.join("\n"))}"` : ""}><i class="fas fa-hammer"></i> Build scene</button>
      </footer>`;
        return head + `<div class="cprnet-arch-main"><div class="cprnet-arch-grid">${this.gridHTML()}</div>${this.menuHTML()}</div>` + foot;
    }
    backgroundHTML() {
        const p = this.plan, own = defaultBackground();
        if (p.background === "system" && !own)
            p.background = "default";
        const options = [["default", "Default background"], ...(own ? [["system", "System NET map"]] : []), ["custom", "Custom…"]];
        const title = p.background === "default" ? (own ? `Default background: ${own}` : "The system's NET map – another default can be set in the Game Settings") : "";
        return `<label>Background <select data-plan="background" title="${esc(title)}">${options.map(([v, l]) => `<option value="${v}" ${p.background === v ? "selected" : ""}>${l}</option>`).join("")}</select></label>`
            + (p.background === "custom" ? `<span class="cprnet-arch-bg"><input type="text" data-plan="backgroundSrc" value="${esc(p.backgroundSrc)}" title="${esc(p.backgroundSrc)}" placeholder="Image or video" aria-label="Background image or video"><button type="button" data-arch="browse" title="Choose an image or video"><i class="fas fa-file-import"></i></button></span>` : "");
    }
    browseBackground() {
        const Picker = foundry.applications.apps.FilePicker.implementation;
        void new Picker({ type: "imagevideo", current: this.plan.backgroundSrc || defaultBackground(), callback: (src) => {
            this.plan.backgroundSrc = src;
            this.render();
        } }).browse();
    }
    gridHTML() {
        const p = this.plan, cols = Math.max(1, ...p.rows.map(r => r.start + r.floors.length)) + 1;
        const style = `grid-template-columns: 2.2em repeat(${cols}, 7.4em);`;
        const lines = Array.from({ length: lastLine(p) + 1 }, (_, line) => {
            const here = p.rows.map((row, r) => ({ row, r })).filter(x => x.row.line === line);
            const cells = [`<div class="cprnet-arch-rowlabel" style="grid-column:1">${ROW(line)}${line ? `<button type="button" data-arch="delrow" data-line="${line}" title="Remove row ${ROW(line)}"><i class="fas fa-xmark"></i></button>` : ""}</div>`];
            for (const { row, r } of here) {
                if (row.from)
                    cells.push(`<div class="cprnet-arch-from" style="grid-column:${row.start + 1}" title="Branch from ${fromLabel(p, row)}">↳ ${fromLabel(p, row)}</div>`);
                row.floors.forEach((f, i) => {
                    const names = f.tokens.map(u => actorOf(u)?.name ?? "?");
                    const sel = this.menu && this.sel.row === r && this.sel.i === i;
                    cells.push(`<div class="cprnet-arch-floor is-${f.type}${sel ? " is-selected" : ""}" draggable="true" style="grid-column:${row.start + i + 2}" data-row="${r}" data-i="${i}" title="${labelOf(row, i)}${f.note ? ` – ${esc(f.note)}` : ""}">
            <span class="cprnet-arch-pos">${labelOf(row, i)}</span>
            <strong>${esc(f.type === "ice" && f.kind ? f.kind : f.type === "demon" && f.kind ? f.kind : TYPES[f.type])}</strong>
            <small>${WITH_DV.has(f.type) ? `DV ${f.dv ?? "–"}` : "&nbsp;"}</small>
            ${names.length ? `<em>${esc(names.join(", "))}</em>` : ""}</div>`);
                });
                cells.push(`<button type="button" class="cprnet-arch-add" style="grid-column:${row.start + row.floors.length + 2}" data-arch="add" data-row="${r}" title="Add a floor behind ${labelOf(row, row.floors.length - 1)}"><i class="fas fa-plus"></i></button>`);
            }
            return `<div class="cprnet-arch-row" style="${style}" data-line="${line}">${cells.join("")}</div>`;
        }).join("");
        return lines + `<div class="cprnet-arch-row cprnet-arch-newrow" style="${style}" data-line="${lastLine(p) + 1}"></div>
      <p class="cprnet-arch-tip">Right-click a floor for its options · double-click Black ICE / a Demon for its sheet · drag a floor to any place, a free one starts a branch there · drag Black ICE / Demon actors from the Actors tab onto a floor</p>`;
    }
    menuHTML() {
        const f = this.floor;
        if (!this.menu || !f)
            return "";
        const r = this.sel.row, row = this.plan.rows[r], label = labelOf(row, this.sel.i);
        const all = netActors(), ice = all.filter(isIceActor), demons = all.filter(isDemonActor);
        const named = (test) => f.tokens.map(actorOf).filter(a => a && test(a)).map(a => a.name).join(", ");
        const iceNow = f.type === "ice" ? (named(isIceActor) || "no token") : "", demonNow = named(isDemonActor) || (f.type === "demon" ? "no token" : "");
        const typeBtn = (t, icon) => `<button type="button" data-arch="type" data-type="${t}" class="${f.type === t ? "is-on" : ""}" ${t === "root" && f.type !== "root" && !rootFits(this.plan, row, this.sel.i) ? `disabled title="${ROOT}${rootOf(this.plan) ? " – there is one already" : ""}"` : ""}><i class="fas ${icon}"></i> ${TYPES[t]}</button>`;
        const list = (kind, actors, none) => `<div class="cprnet-arch-sublist">${actors.map(a => `<button type="button" data-arch="${kind}" data-uuid="${a.uuid}" class="${f.tokens.includes(a.uuid) ? "is-on" : ""}">${esc(a.name)}</button>`).join("")
            || `<small>No ${kind === "ice" ? "Black ICE" : "Demon"} actors in the Actors tab</small>`}${none}</div>`;
        const others = f.tokens.filter(u => { const a = actorOf(u); return !a || !(isIceActor(a) || isDemonActor(a)) || f.tokens.filter(x => isIceActor(actorOf(x))).length > 1; });
        return `<div class="cprnet-arch-menu">
        <header><strong>Floor ${label}</strong><button type="button" data-arch="close" title="Close"><i class="fas fa-xmark"></i></button></header>
        ${typeBtn("password", "fa-lock")}${typeBtn("file", "fa-file")}${typeBtn("control", "fa-gamepad")}${typeBtn("root", "fa-server")}
        <button type="button" data-arch="sub" data-sub="ice" class="cprnet-arch-hassub ${f.type === "ice" ? "is-on" : ""}"><i class="fas fa-skull"></i> Black ICE${iceNow ? `: ${esc(iceNow)}` : ""}<i class="fas fa-caret-${this.sub === "ice" ? "down" : "right"} cprnet-arch-caret"></i></button>
        ${this.sub === "ice" ? list("ice", ice, `<button type="button" data-arch="ice" data-uuid="">Black ICE without token</button>`) : ""}
        <button type="button" data-arch="sub" data-sub="demon" class="cprnet-arch-hassub ${demonNow ? "is-on" : ""}" title="A Demon sits on a Control Node or has a floor of its own"><i class="fas fa-ghost"></i> Demon${demonNow ? `: ${esc(demonNow)}` : ""}<i class="fas fa-caret-${this.sub === "demon" ? "down" : "right"} cprnet-arch-caret"></i></button>
        ${this.sub === "demon" ? list("demon", demons, demonNow ? `<button type="button" data-arch="demon" data-uuid="">${f.type === "demon" ? "Demon without token" : "No Demon"}</button>` : "") : ""}
        ${WITH_DV.has(f.type) ? `<div class="cprnet-arch-dv">DV ${DVS.map(d => `<button type="button" data-arch="dv" data-dv="${d}" class="${Number(f.dv) === d ? "is-on" : ""}">${d}</button>`).join("")}<input type="number" data-floor="dv" value="${f.dv ?? ""}" min="1" max="30" step="1" title="Any DV"></div>` : ""}
        ${others.length ? `<div class="cprnet-arch-tokens">${f.tokens.map((u, k) => `<div class="cprnet-arch-token">${esc(actorOf(u)?.name ?? "missing actor")}<button type="button" data-arch="deltoken" data-k="${k}" title="Remove"><i class="fas fa-xmark"></i></button></div>`).join("")}</div>` : ""}
        <hr>
        <button type="button" data-arch="branch" ${f.type === "root" ? `disabled title="${ROOT}"` : r === 0 && this.sel.i === 0 ? 'disabled title="No branch before the second floor of the main row (Core p. 210)"' : ""}><i class="fas fa-code-branch"></i> Create new branch</button>
        <div class="cprnet-arch-tools">
          <button type="button" data-arch="left" title="Swap with the floor to the left"><i class="fas fa-arrow-left"></i></button>
          <button type="button" data-arch="right" title="Swap with the floor to the right"><i class="fas fa-arrow-right"></i></button>
          <button type="button" data-arch="delete" title="Remove this floor"><i class="fas fa-trash"></i> Remove</button>
        </div>
        <input type="text" data-floor="note" value="${esc(f.note)}" placeholder="GM note (hidden on the floor)">
      </div>`;
    }
    /** a Black ICE floor: that actor's token and image (a floor has one Black ICE of its own) */
    setIce(f, uuid) {
        f.type = "ice";
        f.dv = null;
        this.dropDemon(f);
        f.tokens = f.tokens.filter(u => !isIceActor(actorOf(u)));
        if (uuid)
            f.tokens.unshift(uuid);
        f.kind = uuid ? (tileName(actorOf(uuid), ICE_TILES) ?? "") : "";
    }
    /** the Demon of a floor that becomes something else goes with it */
    dropDemon(f) {
        const gone = f.tokens.filter(u => isDemonActor(actorOf(u)));
        if (!gone.length)
            return;
        f.tokens = f.tokens.filter(u => !gone.includes(u));
        ui.notifications.info(`NET Architect: ${gone.map(u => actorOf(u).name).join(", ")} removed – a Demon sits on a Control Node or has a floor of its own.`);
    }
    /** put a Demon on a floor (one per floor): a Control Node keeps its type, a Demon floor shows the Demon's image */
    setDemon(f, uuid) {
        f.tokens = f.tokens.filter(u => !isDemonActor(actorOf(u)));
        if (uuid)
            f.tokens.push(uuid);
        if (f.type === "demon")
            f.kind = uuid ? (tileName(actorOf(uuid), DEMON_TILES) ?? "") : "";
    }
    /** v2.2.1: a Demon sits on a Control Node or has a floor of its own – ask which; false when cancelled */
    async chooseDemon(f, uuid) {
        const full = (x) => !hasDemon(x) && allFloors(this.plan).filter(hasDemon).length >= demonLimit(this.plan);
        if (uuid && full(f)) {
            ui.notifications.warn("NET Architect: at most one Demon per six floors (Core p. 218).");
            return false;
        }
        if (!uuid || f.type === "demon") {
            this.setDemon(f, uuid);
            return true;
        }
        const name = actorOf(uuid)?.name ?? "Demon", all = this.plan.rows.flatMap((row, r) => row.floors.map((x, i) => ({ x, r, i, label: labelOf(row, i) })));
        const here = all.find(a => a.x === f);
        if (!here)
            return false;
        const nodes = all.filter(a => a.x.type === "control" && a.x !== f && !(a.r === 0 && a.i === 0) && !a.x.tokens.some(u => isDemonActor(actorOf(u))));
        const buttons = {};
        if (f.type === "control")
            buttons.here = { icon: '<i class="fas fa-gamepad"></i>', label: `On Control Node ${here.label}`, callback: () => f };
        buttons.replace = { icon: '<i class="fas fa-ghost"></i>', label: `Replace ${here.label}`, callback: () => "replace" };
        if (f.type !== "control")
            for (const n of nodes)
                buttons[`node${n.label}`] = { icon: '<i class="fas fa-gamepad"></i>', label: `On Control Node ${n.label}`, callback: () => n.x };
        buttons.cancel = { icon: '<i class="fas fa-xmark"></i>', label: "Cancel", callback: () => null };
        const now = f.type === "ice" && f.kind ? f.kind : TYPES[f.type];
        const content = f.type === "control"
            ? `<p>Put <strong>${esc(name)}</strong> on the Control Node ${here.label}, or replace the Control Node with a Demon floor?</p>`
            : `<p>Replace floor ${here.label} (${esc(now)}) with a Demon floor for <strong>${esc(name)}</strong>?${nodes.length ? " Or put the Demon on a Control Node." : ""}</p>`;
        const pick = await Dialog.wait({ title: "NET Architect", content, buttons, default: f.type === "control" ? "here" : "replace", close: () => null });
        // the architecture may have changed while the question was open
        const alive = (x) => this.plan.rows.some(row => row.floors.includes(x));
        if (!pick || !alive(pick === "replace" ? f : pick))
            return false;
        if (full(pick === "replace" ? f : pick)) {
            ui.notifications.warn("NET Architect: at most one Demon per six floors (Core p. 218).");
            return false;
        }
        if (pick === "replace") {
            f.type = "demon";
            f.dv = null;
            f.tokens = f.tokens.filter(u => !isIceActor(actorOf(u)));
            this.setDemon(f, uuid);
        }
        else
            this.setDemon(pick, uuid);
        return true;
    }
    /** right-click on a floor: its menu */
    onContext(event) {
        const cell = event.target.closest?.(".cprnet-arch-floor");
        if (!cell)
            return;
        event.preventDefault();
        event.stopPropagation();
        this.sel = { row: Number(cell.dataset.row), i: Number(cell.dataset.i) };
        this.menu = true;
        this.sub = null;
        this.render();
    }
    async onClick(event) {
        void this.showInfo(null);
        const btn = event.target.closest("[data-arch]");
        // a click outside the open menu closes it
        if (this.menu && !event.target.closest(".cprnet-arch-menu")) {
            this.menu = false;
            this.sub = null;
            if (!btn)
                return void this.render();
        }
        if (!btn)
            return;
        const p = this.plan, act = btn.dataset.arch, row = p.rows[this.sel.row], f = this.floor;
        switch (act) {
            case "generate":
                p.rows = generatePlan({ ...this.gen, dv: p.dv });
                this.sel = { row: 0, i: 0 };
                this.menu = false;
                break;
            case "browse":
                return void this.browseBackground();
            case "build":
                return void buildScene(p, this.folderId).catch(error => { console.error(MODULE, "NET Architect", error); ui.notifications.error(`NET Architect: ${error.message}`); });
            case "add": {
                const r = Number(btn.dataset.row);
                const added = newFloor("password", p.dv);
                p.rows[r].floors.push(added);
                settle(p, p.rows[r]);
                seatRoot(p);
                this.movedTo(added);
                break;
            }
            case "delrow":
                if (!(await this.removeLine(Number(btn.dataset.line))))
                    return;
                break;
            case "close":
                this.menu = false;
                this.sub = null;
                break;
            case "sub":
                this.sub = this.sub === btn.dataset.sub ? null : btn.dataset.sub;
                break;
            case "type":
                if (!f || (btn.dataset.type === "root" && f.type !== "root" && !rootFits(p, row, this.sel.i)))
                    return;
                f.type = btn.dataset.type;
                f.dv = WITH_DV.has(f.type) ? (f.dv ?? p.dv) : null;
                f.kind = "";
                f.tokens = f.tokens.filter(u => !isIceActor(actorOf(u)));
                if (f.type !== "control")
                    this.dropDemon(f);
                this.menu = false;
                break;
            case "ice":
                if (!f)
                    return;
                this.setIce(f, btn.dataset.uuid);
                this.menu = false;
                break;
            case "demon":
                if (!f)
                    return;
                if (!(await this.chooseDemon(f, btn.dataset.uuid)))
                    return;
                this.menu = false;
                break;
            case "dv":
                if (f)
                    f.dv = Number(btn.dataset.dv);
                break;
            case "deltoken":
                f?.tokens.splice(Number(btn.dataset.k), 1);
                break;
            case "left":
            case "right": {
                const j = this.sel.i + (act === "left" ? -1 : 1);
                if (!f || j < 0 || j >= row.floors.length)
                    return;
                // like dragging: a branch stays on its floor
                if (!this.moveFloor(this.sel.row, this.sel.i, this.sel.row, act === "left" ? j : j + 1))
                    return;
                this.menu = true;
                break;
            }
            case "delete":
                if (!f || !(await this.removeFloor(this.sel.row, this.sel.i)))
                    return;
                this.menu = false;
                break;
            case "branch":
                if (!f || f.type === "root" || (this.sel.row === 0 && this.sel.i === 0))
                    return;
                const fresh = { from: { row: this.sel.row, col: row.start + this.sel.i }, start: row.start + this.sel.i + 1, line: lastLine(p) + 1, floors: [newFloor("control", p.dv)] };
                p.rows.push(fresh);
                settle(p, fresh);
                seatRoot(p);
                this.movedTo(fresh.floors[0]);
                this.menu = false;
                break;
            default:
                return;
        }
        this.render();
    }
    dropRows(gone, parents = parentsOf(this.plan)) {
        this.plan.rows = this.plan.rows.filter(row => !gone.has(row));
        relink(this.plan, parents);
        settle(this.plan);
        seatRoot(this.plan);
        this.sel = { row: 0, i: 0 };
    }
    /** a whole line: every branch on it and what hangs on them */
    async removeLine(line) {
        const p = this.plan, parents = parentsOf(p), on = p.rows.filter(row => row.line === line);
        const gone = new Set(on.flatMap(row => [row, ...row.floors.flatMap(f => [...rowsOn(p, f, parents)])]));
        if (gone.size > 1 && !(await Dialog.confirm({ title: "NET Architect", content: `<p>Remove row ${ROW(line)}? ${gone.size} branches go with it (the ones on it and the ones behind them).</p>`, defaultYes: false })))
            return false;
        this.dropRows(gone, parents);
        return true;
    }
    async removeFloor(r, i) {
        const p = this.plan, row = p.rows[r], f = row.floors[i];
        if (r === 0 && row.floors.length === 1)
            return void ui.notifications.warn("NET Architect: the main row needs at least one floor.");
        const parents = parentsOf(p), gone = rowsOn(p, f, parents);
        const reason = tryChange(copyOf(p), test => {
            const links = parentsOf(test), off = rowsOn(test, f, links);
            test.rows.find(x => x.floors.includes(f)).floors.splice(i, 1);
            test.rows = test.rows.filter(x => !off.has(x));
            relink(test, links);
        });
        if (reason)
            return void ui.notifications.warn(`NET Architect: not possible – ${reason}.`);
        if (gone.size && !(await Dialog.confirm({ title: "NET Architect", content: `<p>${gone.size} branch${gone.size > 1 ? "es" : ""} start${gone.size > 1 ? "" : "s"} behind this floor. Remove ${gone.size > 1 ? "them" : "it"} too?</p>`, defaultYes: false })))
            return false;
        row.floors.splice(i, 1);
        this.dropRows(gone, parents);
        return true;
    }
    onChange(event) {
        const t = event.target, p = this.plan, f = this.floor;
        if (t.dataset.gen) {
            const key = t.dataset.gen;
            if (["branches", "ice", "nodes", "files"].includes(key) && (t.type !== "number" || t.value === "")) {
                // the dropdown: Random, a number, or a field for any number; an emptied field is Random again
                if (t.value === "custom") {
                    this.custom.add(key);
                    this.gen[key] = typeof this.gen[key] === "number" ? this.gen[key] : 5;
                    return void Promise.resolve(this.render()).then(() => this.element?.querySelector(`input[data-gen="${key}"]`)?.select());
                }
                this.gen[key] = t.type === "number" || t.value === "random" ? "random" : Number(t.value);
                if (this.custom.delete(key))
                    this.render();
                return;
            }
            this.gen[t.dataset.gen] = t.type === "checkbox" ? t.checked : t.type === "number" ? Math.max(Number(t.min) || 0, Math.min(Number(t.max) || 99, Number(t.value) || 0)) : t.value;
            return;
        }
        if (t.dataset.plan) {
            const key = t.dataset.plan;
            if (key === "name" || key === "autoName") {
                // a name typed in switches "Auto Name" off, a field left empty switches it on again; no redraw: it would swallow a click on "Build scene"
                p.autoName = key === "name" ? !t.value.trim() : t.checked;
                p.name = p.autoName ? autoName(p) : key === "name" ? t.value : p.name;
                const name = this.element.querySelector('[data-plan="name"]');
                name.value = name.title = p.name;
                this.element.querySelector('[data-plan="autoName"]').checked = p.autoName;
            }
            else if (key === "animated")
                p.animated = t.checked;
            else if (key === "background") {
                p.background = t.value;
                this.render();
                if (t.value === "custom" && !p.backgroundSrc)
                    this.browseBackground();
            }
            else if (key === "backgroundSrc")
                p.backgroundSrc = t.title = t.value.trim();
            else if (key === "dv") {
                p.dv = Number(t.value);
                for (const row of p.rows)
                    for (const fl of row.floors)
                        if (WITH_DV.has(fl.type))
                            fl.dv = p.dv;
                this.render();
            }
            return;
        }
        if (!f || !t.dataset.floor)
            return;
        switch (t.dataset.floor) {
            case "dv":
                f.dv = t.value === "" ? null : Math.max(1, Number(t.value) || 0);
                break;
            case "note":
                f.note = t.value;
                return void this.render();
        }
        this.render();
    }
    /** v2.2.1: floors are moved by drag & drop */
    onDragStart(event) {
        const cell = event.target.closest?.(".cprnet-arch-floor");
        if (!cell)
            return;
        this.dragging = { row: Number(cell.dataset.row), i: Number(cell.dataset.i) };
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("application/x-cprnet-floor", "1");
        cell.classList.add("is-dragging");
        if (this.menu) {
            this.menu = false;
            this.sub = null;
            this.element.querySelector(".cprnet-arch-menu")?.remove();
            this.element.querySelector(".cprnet-arch-floor.is-selected")?.classList.remove("is-selected");
        }
    }
    /** where a dragged floor would land: on another floor { row, i } = in front of floor i of that row,
     *  on a free cell { line, level } with a preview (column, the floor the new branch starts behind) */
    dropTarget(event) {
        const first = this.element.querySelector(".cprnet-arch-floor")?.getBoundingClientRect(), drag = this.dragging, p = this.plan;
        if (!first || !drag || !event.target.closest?.(".cprnet-arch-grid"))
            return null;
        const el = event.target.closest(".cprnet-arch-row"), line = el ? Number(el.dataset.line) : lastLine(p) + 1;
        const pitch = first.width + 10, level = Math.max(line ? 1 : 0, Math.floor((event.clientX - first.left + 5) / pitch));
        const row = p.rows.findIndex(x => x.line === line && covers(x, level));
        if (row >= 0) {
            const i = level - p.rows[row].start, right = event.clientX > first.left + level * pitch + first.width / 2;
            if (row === drag.row && i === drag.i)
                return null;
            // within its own row the floor takes the place it is dropped on
            const to = row === drag.row ? i + (i > drag.i ? 1 : 0) : i + (right ? 1 : 0);
            const cell = this.element.querySelector(`.cprnet-arch-floor[data-row="${row}"][data-i="${i}"]`);
            const why = to === drag.i && row === drag.row ? "" : tryChange(copyOf(p), test => insertAt(test, drag.row, drag.i, row, to));
            return { row, i: to, cell, side: to > i ? "right" : "left", blocked: why };
        }
        const test = copyOf(p), f = p.rows[drag.row]?.floors[drag.i], seat = placeAt(test, drag.row, drag.i, line, level);
        if (!seat)
            return null;
        const why = seatRoot(test);
        const ids = new Map(p.rows.flatMap(x => x.floors).map((x, k) => [x, k]));
        const same = shapeOf(test, ids) === shapeOf(p, ids);
        if (same && f.type !== "root")
            return null;
        if (why || same || startsEarly(test))
            return { free: true, line, level, col: level, from: "", blocked: why || (same ? ROOT : EARLY) };
        // named as it is on screen now – the move may shift its column
        if (f.type === "root") {
            const way = test.rows.find(x => x.floors.includes(f));
            return { free: true, line, level, at: way.line, col: way.start + way.floors.indexOf(f), from: "" };
        }
        const i = seat.floors.indexOf(f), pf = i === 0 ? parentsOf(test).get(seat) : null, home = pf && p.rows.find(x => x.floors.includes(pf));
        return { free: true, line, level, col: seat.start + i, from: home ? labelOf(home, home.floors.indexOf(pf)) : "" };
    }
    markDrop(target) {
        const key = target ? JSON.stringify({ ...target, cell: undefined }) : "";
        if (key === this.marked)
            return;
        this.marked = key;
        const el = this.element;
        for (const x of el?.querySelectorAll(".is-drop-left, .is-drop-right, .is-drop-blocked") ?? [])
            x.classList.remove("is-drop-left", "is-drop-right", "is-drop-blocked");
        el?.querySelectorAll(".cprnet-arch-ghost").forEach(x => x.remove());
        target?.cell?.classList.add(`is-drop-${target.blocked ? "blocked" : target.side}`);
        if (!target?.free)
            return;
        const ghost = document.createElement("div");
        ghost.className = `cprnet-arch-ghost${target.blocked ? " is-blocked" : ""}`;
        ghost.style.gridColumn = String(target.col + 2);
        ghost.textContent = target.blocked ? "Not allowed" : target.from ? `New branch ↳ ${target.from}` : "Move here";
        el?.querySelector(`.cprnet-arch-row[data-line="${target.at ?? target.line}"]`)?.append(ghost);
    }
    onDragOver(event) {
        if (!this.dragging) {
            if (event.target.closest?.(".cprnet-arch-floor"))
                event.preventDefault();
            return;
        }
        const target = this.dropTarget(event);
        this.markDrop(target);
        if (target) {
            event.preventDefault();
            event.dataTransfer.dropEffect = "move";
        }
    }
    /** move floor (fr, fi) in front of floor ti of row tr; branches stay on their floor */
    moveFloor(fr, fi, tr, ti) {
        const p = this.plan, src = p.rows[fr], f = src?.floors[fi], dst = p.rows[tr];
        if (!f || !dst)
            return false;
        if (fr === tr && (ti === fi || ti === fi + 1))
            return false;
        const reason = tryChange(p, test => insertAt(test, fr, fi, tr, ti));
        if (reason)
            return void ui.notifications.warn(`NET Architect: not possible – ${reason}.`);
        return this.movedTo(f);
    }
    /** drop on a free cell */
    moveToCell(fr, fi, line, level) {
        const f = this.plan.rows[fr]?.floors[fi];
        if (fr === 0 && this.plan.rows[0].floors.length === 1)
            return void ui.notifications.warn("NET Architect: the main row needs at least one floor.");
        const reason = tryChange(this.plan, test => (placeAt(test, fr, fi, line, level) ? "" : "no floor to start from"));
        if (reason)
            return void ui.notifications.warn(`NET Architect: not possible – ${reason}.`);
        return this.movedTo(f);
    }
    movedTo(f) {
        const rows = this.plan.rows;
        const r = rows.findIndex(x => x.floors.includes(f));
        this.sel = { row: r, i: rows[r].floors.indexOf(f) };
        this.menu = false;
        return true;
    }
    async onDrop(event) {
        if (this.dragging) {
            event.preventDefault();
            const from = this.dragging, target = this.dropTarget(event); // (reads this.dragging)
            this.dragging = null;
            this.markDrop(null);
            if (target && (target.free ? this.moveToCell(from.row, from.i, target.line, target.level) : this.moveFloor(from.row, from.i, target.row, target.i))) {
                // redraw after "dragend": the browser must not lose the dragged element before its drag is over
                const draw = () => { if (this.afterDrag === draw) { this.afterDrag = null; this.render(); } };
                this.afterDrag = draw;
                setTimeout(draw, 300);
            }
            else
                this.element.querySelector(".is-dragging")?.classList.remove("is-dragging");
            return;
        }
        const cell = event.target.closest?.(".cprnet-arch-floor");
        if (!cell)
            return;
        event.preventDefault();
        let data;
        try {
            data = JSON.parse(event.dataTransfer?.getData("text/plain") || "{}");
        }
        catch {
            return;
        }
        if (data?.type !== "Actor" || !data.uuid)
            return;
        this.sel = { row: Number(cell.dataset.row), i: Number(cell.dataset.i) };
        const actor = actorOf(data.uuid), f = this.floor;
        if (isIceActor(actor))
            this.setIce(f, data.uuid);
        else if (isDemonActor(actor)) {
            if (!(await this.chooseDemon(f, data.uuid)))
                return;
        }
        else {
            ui.notifications.info(`NET Architect: ${actor?.name ?? "This actor"} is no Black ICE or Demon – placed above the floor anyway.`);
            f.tokens.push(data.uuid);
        }
        this.menu = false;
        this.render();
    }
}

export function openArchitect(folderId) {
    if (!game.user?.isGM)
        return;
    const open = foundry.applications.instances?.get("cprnet-architect");
    if (open) {
        if (folderId)
            open.folderId = folderId;
        return void open.render({ force: true });
    }
    new NetArchitect(folderId).render({ force: true });
}
const inNetFolder = (folder) => { for (let f = folder; f; f = f.folder) if (/^net$/i.test(String(f.name ?? ""))) return true; return false; };
export function registerArchitect() {
    game.settings.register(MODULE, "netArchBackground", {
        name: "Default background",
        hint: "Image or video behind the scenes the NET Architect builds (\"Default background\" there). Empty: the NET map of the Cyberpunk RED system. Scenes that exist already stay as they are.",
        scope: "world", config: true, type: String, filePicker: "imagevideo", default: "",
    });
    // Scenes tab: a button next to "Create Scene" (GM)
    Hooks.on("renderSceneDirectory", (app, html) => {
        const root = elementOf(html);
        if (!game.user?.isGM || !root || root.querySelector(".cprnet-arch-open"))
            return;
        const actions = root.querySelector(".header-actions");
        if (!actions)
            return;
        const button = document.createElement("button");
        button.type = "button";
        button.className = "cprnet-arch-open";
        button.innerHTML = `<i class="fa-solid fa-network-wired" inert></i><span>NET Architect</span>`;
        button.title = "Easy Net Arch: generate or design a NET architecture scene";
        button.addEventListener("click", () => openArchitect());
        actions.append(button);
    });
    // right-click on the folder "NET" (or a subfolder): the new scene goes into it
    Hooks.on("getFolderContextOptions", (app, items) => {
        if (app?.constructor?.name !== "SceneDirectory" && app?.documentName !== "Scene")
            return;
        const folderOf = (header) => fromUuidSync(header.closest(".directory-item")?.dataset.uuid ?? "");
        items.push({
            name: "New NET Architecture", icon: '<i class="fa-solid fa-network-wired"></i>',
            condition: (header) => { const f = folderOf(elementOf(header)); return !!game.user?.isGM && f?.type === "Scene" && inNetFolder(f); },
            callback: (header) => openArchitect(folderOf(elementOf(header))?.id),
        });
    });
}
