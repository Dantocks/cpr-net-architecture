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

/** the architecture's actors: Black ICE and Demons of the Actors tab */
function netActors() {
    return Array.from(game.actors ?? []).filter(a => isIceActor(a) || isDemonActor(a)).sort((a, b) => String(a.name).localeCompare(String(b.name)));
}
const actorOf = (uuid) => (uuid ? fromUuidSync(uuid) : null);

// ---------- generator ----------
/** a random architecture: main row with Passwords in front of the branches (like the system's own NET examples),
 *  Control Nodes and Files preferably at the end of the branches, Black ICE spread over the rest, the Demon next to a
 *  Control Node (never on Floor 1), Root at the end of the main row */
export function generatePlan(g) {
    const dv = Number(g.dv) || 8;
    const ice = netActors().filter(isIceActor), named = ice.filter(a => tileName(a, ICE_TILES));
    const contents = [...Array(Math.max(0, g.nodes)).fill("control"), ...Array(Math.max(0, g.files)).fill("file"), ...Array(Math.max(0, g.ice)).fill("ice")];
    let main = Math.max(2, Math.min(16, Number(g.floors) || 6));
    const branches = Math.max(0, Math.min(6, Number(g.branches) || 0));
    // branch parents: floors 2 … n-1 of the main row; the rightmost branch takes the top row, so no branch crosses another
    const parents = [];
    for (let b = 0; b < branches; b++)
        parents.push(1 + rand(Math.max(1, main - 2)));
    parents.sort((a, b) => b - a);
    const rows = [{ from: null, start: 0, floors: Array.from({ length: main }, () => null) }];
    for (const col of parents)
        rows.push({ from: { row: 0, col }, start: col + 1, floors: [null] });
    // more contents than floors: longer branches, then a longer main row
    let free = rows.reduce((n, r) => n + r.floors.length, 0) - new Set(parents).size;
    for (let r = 1; free < contents.length && r < rows.length; r++, free++)
        rows[r].floors.push(null);
    while (free < contents.length) {
        rows[0].floors.push(null);
        free++;
    }
    main = rows[0].floors.length;
    for (const col of parents)
        rows[0].floors[col] = newFloor("password", dv);
    const pool = shuffle(contents.slice());
    // branch ends get the valuables first
    for (const row of rows.slice(1)) {
        const end = row.floors.length - 1, i = pool.findIndex(c => c !== "ice");
        row.floors[end] = newFloor(i >= 0 ? pool.splice(i, 1)[0] : (pool.shift() ?? "password"), dv);
    }
    const open = shuffle(rows.flatMap((row, r) => row.floors.map((f, i) => (f ? null : { r, i }))).filter(Boolean));
    // the main row's last free floor gets a valuable too (the goal of the run)
    const last = open.filter(s => s.r === 0).sort((a, b) => b.i - a.i)[0];
    if (last) {
        const i = pool.findIndex(c => c !== "ice");
        if (i >= 0) {
            rows[0].floors[last.i] = newFloor(pool.splice(i, 1)[0], dv);
            open.splice(open.indexOf(last), 1);
        }
    }
    for (const s of open)
        rows[s.r].floors[s.i] = newFloor(pool.shift() ?? "password", dv);
    // Black ICE: one actor per ICE floor (its image when the system has one)
    for (const row of rows)
        for (const f of row.floors)
            if (f.type === "ice") {
                const actor = (named.length ? named : ice)[rand((named.length ? named : ice).length || 1)];
                f.kind = tileName(actor, ICE_TILES) ?? "";
                if (actor)
                    f.tokens.push(actor.uuid);
            }
    if (g.root)
        rows[0].floors.push(newFloor("root"));
    // the Demon: above a Control Node (not Floor 1), else above Root / the last floor
    if (g.demon && g.demon !== "none") {
        const demons = netActors().filter(isDemonActor);
        const actor = demons.find(a => new RegExp(`\\b${g.demon}\\b`, "i").test(String(a.name))) ?? (g.demon === "any" ? demons[rand(demons.length || 1)] : undefined);
        const nodes = rows.flatMap((row, r) => row.floors.map((f, i) => ({ f, first: r === 0 && i === 0 }))).filter(x => x.f.type === "control" && !x.first);
        const spot = nodes.length ? nodes[rand(nodes.length)].f : rows[0].floors[rows[0].floors.length - 1];
        if (actor)
            spot.tokens.push(actor.uuid);
        else
            ui.notifications.warn(`NET Architect: no ${g.demon === "any" ? "Demon" : g.demon[0].toUpperCase() + g.demon.slice(1)} actor in the Actors tab – the Demon is left out.`);
    }
    if (contents.includes("ice") && !ice.length)
        ui.notifications.warn("NET Architect: no Black ICE actor in the Actors tab – the Black ICE floors get no token.");
    return rows;
}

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
    plan.rows.forEach((row, r) => {
        row.floors.forEach((f, i) => {
            const level = row.start + i, x = floorX(level), y = rowY(r);
            levels = Math.max(levels, level + 1);
            tiles.push({ texture: { src: textureOf(f, dir, ext) }, x, y, width: 3 * G, height: 3 * G, rotation: 0, hidden: false, locked: true,
                flags: { [MODULE]: { [FLOOR_FLAG]: { type: f.type === "root" ? "empty" : f.type, dv: WITH_DV.has(f.type) && Number.isFinite(Number(f.dv)) && f.dv !== null ? Number(f.dv) : null } } } });
            addArrow(G * (1 + 4 * level), G * (3 + 4 * r));
            tokenSpots(f.tokens.length).forEach((s, k) => tokens.push({ uuid: f.tokens[k], x: x + s.dx * G, y: y - s.dy * G }));
            if (f.note?.trim())
                notes.push({ x: x + 8, y: y + 8, text: f.note.trim() });
        });
        // a branch: down from the middle of its parent floor, then right into its first floor
        if (row.from) {
            const c = row.from.col, ax = G * (4 * c + 3);
            for (let gy = 4 * row.from.row + 5; gy <= 4 * r + 2; gy++)
                addArrow(ax, G * gy, 90);
            addArrow(G * (4 * c + 3), G * (3 + 4 * r));
            addArrow(G * (4 * c + 4), G * (3 + 4 * r));
        }
    });
    return { tiles, tokens, notes, width: Math.max(3840, G * (4 * levels + 3)), height: Math.max(2160, G * (4 * plan.rows.length + 1)) };
}

// ---------- rule hints (Core / Going Quiet as summarised in the rules journal) ----------
export function hintsOf(plan) {
    const out = [], all = plan.rows.flatMap((row, r) => row.floors.map((f, i) => ({ f, label: `${ROW(r)}${row.start + i + 1}`, first: r === 0 && i === 0 })));
    const demonsOn = (f) => f.tokens.filter(u => isDemonActor(actorOf(u))).length + (f.type === "demon" ? 1 : 0);
    let demons = 0;
    for (const { f, label, first } of all) {
        const d = demonsOn(f);
        demons += d;
        if (d && first)
            out.push(`${label}: never put a Demon on Floor 1.`);
        if (d > 1)
            out.push(`${label}: only one Demon per floor.`);
        if (f.tokens.filter(u => isIceActor(actorOf(u))).length > 3)
            out.push(`${label}: at most three Black ICE per floor.`);
        if (f.tokens.some(u => !actorOf(u)))
            out.push(`${label}: a token's actor no longer exists.`);
        if (WITH_DV.has(f.type) && !Number.isFinite(Number(f.dv ?? NaN)))
            out.push(`${label}: no DV.`);
    }
    if (demons > Math.max(1, Math.ceil(all.length / 6)))
        out.push(`${demons} Demons on ${all.length} floors – at most one per six floors.`);
    plan.rows.forEach((row, r) => {
        if (!row.from)
            return;
        for (let k = row.from.row + 1; k < r; k++) {
            const other = plan.rows[k];
            if (row.from.col >= other.start && row.from.col < other.start + other.floors.length)
                out.push(`Branch ${ROW(r)} crosses floor ${ROW(k)}${row.from.col + 1} – move branch ${ROW(r)} up (↑) or change the floors.`);
        }
    });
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
export async function buildScene(plan, folderId) {
    if (!game.user?.isGM)
        return;
    if (!plan.rows[0]?.floors.length)
        return void ui.notifications.warn("NET Architect: the architecture has no floor.");
    const layout = layoutOf(plan);
    let folder = netFolder(folderId);
    if (!folder)
        folder = await Folder.create({ name: "NET", type: "Scene" });
    let name = String(plan.name ?? "").trim() || "NET Architecture";
    for (let n = 2; game.scenes?.some(s => s.name === name); n++)
        name = `${String(plan.name ?? "").trim() || "NET Architecture"} (${n})`;
    const data = await templateScene(plan.animated);
    Object.assign(data, { name, folder: folder?.id ?? null, width: layout.width, height: layout.height, navigation: false });
    const scene = await Scene.create(data);
    if (!scene)
        return;
    await scene.createEmbeddedDocuments("Tile", layout.tiles);
    const tokens = [];
    for (const t of layout.tokens) {
        const actor = await fromUuid(t.uuid).catch(() => null);
        if (!actor)
            continue;
        const doc = await actor.getTokenDocument({ x: t.x, y: t.y, hidden: true });
        const obj = doc.toObject();
        delete obj._id;
        tokens.push(obj);
    }
    if (tokens.length)
        await scene.createEmbeddedDocuments("Token", tokens);
    if (layout.notes.length)
        await scene.createEmbeddedDocuments("Drawing", layout.notes.map(n => ({ x: n.x, y: n.y, shape: { type: "r", width: 3 * G - 16, height: 60 }, text: n.text,
            fontSize: 22, textColor: "#ffffff", fillAlpha: 0, strokeAlpha: 0, hidden: true, locked: true })));
    const floors = plan.rows.reduce((n, r) => n + r.floors.length, 0);
    ui.notifications.info(`NET Architect: "${name}" built – ${floors} floors, ${tokens.length} token${tokens.length === 1 ? "" : "s"} (hidden from players)${folder ? ` in the folder "${folder.name}"` : ""}.`);
    await scene.view();
    return scene;
}

// ---------- window ----------
const DEFAULTS = { floors: 6, branches: 1, ice: 2, nodes: 2, files: 1, demon: "none", root: true };
export class NetArchitect extends foundry.applications.api.ApplicationV2 {
    plan;
    gen = { ...DEFAULTS };
    sel = { row: 0, i: 0 };
    menu = false; // the floor menu is open on the selected floor
    sub = null;   // its open list: "ice" | "demon"
    folderId;
    constructor(folderId) {
        super({});
        this.folderId = folderId;
        this.plan = { name: "New NET Architecture", dv: 8, animated: true, rows: [] };
        this.plan.rows = generatePlan({ ...this.gen, dv: this.plan.dv });
    }
    static DEFAULT_OPTIONS = {
        id: "cprnet-architect",
        classes: ["cprnet-architect", "themed", "theme-dark"],
        window: { title: "NET Architect", icon: "fa-solid fa-network-wired", resizable: true, minimizable: true },
        position: { width: 1020, height: 640 },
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
        el.addEventListener("dragover", event => { if (event.target.closest?.(".cprnet-arch-floor")) event.preventDefault(); });
        el.addEventListener("drop", event => this.onDrop(event));
        el.addEventListener("keydown", event => { if (event.key === "Escape" && this.menu) { event.stopPropagation(); this.closeMenu(); } });
    }
    async _onRender(context, options) {
        await super._onRender(context, options);
        this.placeMenu();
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
        const num = (key, label, min, max) => `<label>${label} <input type="number" data-gen="${key}" value="${g[key]}" min="${min}" max="${max}" step="1"></label>`;
        const demonOpts = [["none", "No Demon"], ["imp", "Imp"], ["efreet", "Efreet"], ["balron", "Balron"], ["any", "Any Demon"]]
            .map(([v, l]) => `<option value="${v}" ${g.demon === v ? "selected" : ""}>${l}</option>`).join("");
        const head = `<section class="cprnet-arch-head">
        <label class="cprnet-arch-name">Name <input type="text" data-plan="name" value="${esc(p.name)}"></label>
        <label>Difficulty <select data-plan="dv" title="Sets the DV of every Password, File and Control Node">${DVS.map(d => `<option value="${d}" ${p.dv === d ? "selected" : ""}>DV ${d}</option>`).join("")}</select></label>
        <label class="cprnet-arch-check"><input type="checkbox" data-plan="animated" ${p.animated ? "checked" : ""}> animated</label>
      </section>
      <section class="cprnet-arch-gen">
        ${num("floors", "Floors", 2, 16)}${num("branches", "Branches", 0, 6)}${num("ice", "Black ICE", 0, 12)}${num("nodes", "Control Nodes", 0, 12)}${num("files", "Files", 0, 12)}
        <label><select data-gen="demon">${demonOpts}</select></label>
        <label class="cprnet-arch-check"><input type="checkbox" data-gen="root" ${g.root ? "checked" : ""}> Root</label>
        <button type="button" data-arch="generate" title="Roll a new architecture – replaces the current one"><i class="fas fa-dice-d10"></i> Generate</button>
      </section>`;
        const hints = hintsOf(p);
        const foot = `<footer class="cprnet-arch-foot">
        <span class="cprnet-arch-hints ${hints.length ? "has-hints" : ""}" title="${esc(hints.join("\n"))}">${hints.length ? `<i class="fas fa-triangle-exclamation"></i> ${esc(hints[0])}${hints.length > 1 ? ` (+${hints.length - 1})` : ""}` : `<i class="fas fa-check"></i> No rule hints`}</span>
        <button type="button" data-arch="build"><i class="fas fa-hammer"></i> Build scene</button>
      </footer>`;
        return head + `<div class="cprnet-arch-main"><div class="cprnet-arch-grid">${this.gridHTML()}</div>${this.menuHTML()}</div>` + foot;
    }
    gridHTML() {
        const p = this.plan, cols = Math.max(1, ...p.rows.map(r => r.start + r.floors.length)) + 1;
        const style = `grid-template-columns: 2.2em repeat(${cols}, 7.4em);`;
        const rows = p.rows.map((row, r) => {
            const cells = [`<div class="cprnet-arch-rowlabel" style="grid-column:1">${ROW(r)}${row.from ? `${r > 1 && p.rows[r].from.row !== r - 1 ? `<button type="button" data-arch="uprow" data-row="${r}" title="Move branch ${ROW(r)} one row up"><i class="fas fa-arrow-up"></i></button>` : ""}<button type="button" data-arch="delrow" data-row="${r}" title="Remove branch ${ROW(r)}"><i class="fas fa-xmark"></i></button>` : ""}</div>`];
            if (row.from)
                cells.push(`<div class="cprnet-arch-from" style="grid-column:${row.start + 1}" title="Branch from ${ROW(row.from.row)}${row.from.col + 1}">↳ ${ROW(row.from.row)}${row.from.col + 1}</div>`);
            row.floors.forEach((f, i) => {
                const names = f.tokens.map(u => actorOf(u)?.name ?? "?");
                const sel = this.menu && this.sel.row === r && this.sel.i === i;
                cells.push(`<div class="cprnet-arch-floor is-${f.type}${sel ? " is-selected" : ""}" style="grid-column:${row.start + i + 2}" data-row="${r}" data-i="${i}" title="${ROW(r)}${row.start + i + 1}${f.note ? ` – ${esc(f.note)}` : ""}">
            <span class="cprnet-arch-pos">${ROW(r)}${row.start + i + 1}</span>
            <strong>${esc(f.type === "ice" && f.kind ? f.kind : f.type === "demon" && f.kind ? f.kind : TYPES[f.type])}</strong>
            <small>${WITH_DV.has(f.type) ? `DV ${f.dv ?? "–"}` : "&nbsp;"}</small>
            ${names.length ? `<em>${esc(names.join(", "))}</em>` : ""}</div>`);
            });
            cells.push(`<button type="button" class="cprnet-arch-add" style="grid-column:${row.start + row.floors.length + 2}" data-arch="add" data-row="${r}" title="Add a floor to ${ROW(r)}"><i class="fas fa-plus"></i></button>`);
            return `<div class="cprnet-arch-row" style="${style}">${cells.join("")}</div>`;
        }).join("");
        return rows + `<p class="cprnet-arch-tip">Click a floor for its options · you can also drag Black ICE / Demon actors from the Actors tab onto a floor</p>`;
    }
    menuHTML() {
        const f = this.floor;
        if (!this.menu || !f)
            return "";
        const r = this.sel.row, row = this.plan.rows[r], label = `${ROW(r)}${row.start + this.sel.i + 1}`;
        const all = netActors(), ice = all.filter(isIceActor), demons = all.filter(isDemonActor);
        const named = (test) => f.tokens.map(actorOf).filter(a => a && test(a)).map(a => a.name).join(", ");
        const iceNow = f.type === "ice" ? (named(isIceActor) || "no token") : "", demonNow = named(isDemonActor);
        const typeBtn = (t, icon) => `<button type="button" data-arch="type" data-type="${t}" class="${f.type === t ? "is-on" : ""}"><i class="fas ${icon}"></i> ${TYPES[t]}</button>`;
        const list = (kind, actors, none) => `<div class="cprnet-arch-sublist">${actors.map(a => `<button type="button" data-arch="${kind}" data-uuid="${a.uuid}" class="${f.tokens.includes(a.uuid) ? "is-on" : ""}">${esc(a.name)}</button>`).join("")
            || `<small>No ${kind === "ice" ? "Black ICE" : "Demon"} actors in the Actors tab</small>`}${none}</div>`;
        const others = f.tokens.filter(u => { const a = actorOf(u); return !a || !(isIceActor(a) || isDemonActor(a)) || f.tokens.filter(x => isIceActor(actorOf(x))).length > 1; });
        return `<div class="cprnet-arch-menu">
        <header><strong>Floor ${label}</strong><button type="button" data-arch="close" title="Close"><i class="fas fa-xmark"></i></button></header>
        ${typeBtn("password", "fa-lock")}${typeBtn("file", "fa-file")}${typeBtn("control", "fa-gamepad")}${typeBtn("root", "fa-server")}
        <button type="button" data-arch="sub" data-sub="ice" class="cprnet-arch-hassub ${f.type === "ice" ? "is-on" : ""}"><i class="fas fa-skull"></i> Black ICE${iceNow ? `: ${esc(iceNow)}` : ""}<i class="fas fa-caret-${this.sub === "ice" ? "down" : "right"} cprnet-arch-caret"></i></button>
        ${this.sub === "ice" ? list("ice", ice, `<button type="button" data-arch="ice" data-uuid="">Black ICE without token</button>`) : ""}
        <button type="button" data-arch="sub" data-sub="demon" class="cprnet-arch-hassub ${demonNow ? "is-on" : ""}" title="A Demon stands above this floor"><i class="fas fa-ghost"></i> Demon${demonNow ? `: ${esc(demonNow)}` : ""}<i class="fas fa-caret-${this.sub === "demon" ? "down" : "right"} cprnet-arch-caret"></i></button>
        ${this.sub === "demon" ? list("demon", demons, demonNow ? `<button type="button" data-arch="demon" data-uuid="">No Demon</button>` : "") : ""}
        ${WITH_DV.has(f.type) ? `<div class="cprnet-arch-dv">DV ${DVS.map(d => `<button type="button" data-arch="dv" data-dv="${d}" class="${Number(f.dv) === d ? "is-on" : ""}">${d}</button>`).join("")}<input type="number" data-floor="dv" value="${f.dv ?? ""}" min="1" max="30" step="1" title="Any DV"></div>` : ""}
        ${others.length ? `<div class="cprnet-arch-tokens">${f.tokens.map((u, k) => `<div class="cprnet-arch-token">${esc(actorOf(u)?.name ?? "missing actor")}<button type="button" data-arch="deltoken" data-k="${k}" title="Remove"><i class="fas fa-xmark"></i></button></div>`).join("")}</div>` : ""}
        <hr>
        <button type="button" data-arch="branch"><i class="fas fa-code-branch"></i> Create new branch</button>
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
        f.tokens = f.tokens.filter(u => !isIceActor(actorOf(u)));
        if (uuid)
            f.tokens.unshift(uuid);
        f.kind = uuid ? (tileName(actorOf(uuid), ICE_TILES) ?? "") : "";
    }
    /** a Demon above the floor (one per floor) – the floor keeps its type */
    setDemon(f, uuid) {
        f.tokens = f.tokens.filter(u => !isDemonActor(actorOf(u)));
        if (uuid)
            f.tokens.push(uuid);
    }
    async onClick(event) {
        const cell = event.target.closest(".cprnet-arch-floor");
        const btn = event.target.closest("[data-arch]");
        if (cell && !btn) {
            const sel = { row: Number(cell.dataset.row), i: Number(cell.dataset.i) };
            const same = this.menu && sel.row === this.sel.row && sel.i === this.sel.i;
            this.sel = sel;
            this.menu = !same;
            this.sub = null;
            return void this.render();
        }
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
            case "build":
                return void buildScene(p, this.folderId).catch(error => { console.error(MODULE, "NET Architect", error); ui.notifications.error(`NET Architect: ${error.message}`); });
            case "add": {
                const r = Number(btn.dataset.row);
                p.rows[r].floors.push(newFloor("password", p.dv));
                this.sel = { row: r, i: p.rows[r].floors.length - 1 };
                break;
            }
            case "uprow": {
                const r = Number(btn.dataset.row);
                if (r < 2 || p.rows[r].from?.row === r - 1)
                    return;
                [p.rows[r - 1], p.rows[r]] = [p.rows[r], p.rows[r - 1]];
                for (const x of p.rows)
                    if (x.from)
                        x.from.row = x.from.row === r ? r - 1 : x.from.row === r - 1 ? r : x.from.row;
                if (this.sel.row === r || this.sel.row === r - 1)
                    this.sel.row = this.sel.row === r ? r - 1 : r;
                break;
            }
            case "delrow":
                if (!(await this.removeRow(Number(btn.dataset.row))))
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
                if (!f)
                    return;
                f.type = btn.dataset.type;
                f.dv = WITH_DV.has(f.type) ? (f.dv ?? p.dv) : null;
                f.kind = "";
                f.tokens = f.tokens.filter(u => !isIceActor(actorOf(u)));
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
                this.setDemon(f, btn.dataset.uuid);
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
                [row.floors[this.sel.i], row.floors[j]] = [row.floors[j], row.floors[this.sel.i]];
                this.sel.i = j;
                break;
            }
            case "delete":
                if (!f || !(await this.removeFloor(this.sel.row, this.sel.i)))
                    return;
                this.menu = false;
                break;
            case "branch":
                if (!f)
                    return;
                p.rows.push({ from: { row: this.sel.row, col: row.start + this.sel.i }, start: row.start + this.sel.i + 1, floors: [newFloor("control", p.dv)] });
                this.sel = { row: p.rows.length - 1, i: 0 };
                this.menu = false;
                break;
            default:
                return;
        }
        this.render();
    }
    /** a row and every branch that hangs on it */
    rowsBelow(r) {
        const out = new Set([r]);
        let grew = true;
        while (grew) {
            grew = false;
            this.plan.rows.forEach((row, k) => { if (row.from && out.has(row.from.row) && !out.has(k)) { out.add(k); grew = true; } });
        }
        return out;
    }
    dropRows(set) {
        const old = this.plan.rows, map = new Map();
        const keep = old.filter((_, k) => !set.has(k));
        old.forEach((row, k) => { if (!set.has(k)) map.set(k, keep.indexOf(row)); });
        for (const row of keep)
            if (row.from)
                row.from.row = map.get(row.from.row);
        this.plan.rows = keep;
        this.sel = { row: 0, i: 0 };
    }
    async removeRow(r) {
        const set = this.rowsBelow(r);
        if (set.size > 1 && !(await Dialog.confirm({ title: "NET Architect", content: `<p>Branch ${ROW(r)} has ${set.size - 1} more branch${set.size > 2 ? "es" : ""} on it. Remove them all?</p>`, defaultYes: false })))
            return false;
        this.dropRows(set);
        return true;
    }
    async removeFloor(r, i) {
        const p = this.plan, row = p.rows[r], col = row.start + i;
        if (r === 0 && row.floors.length === 1)
            return void ui.notifications.warn("NET Architect: the main row needs at least one floor.");
        const hanging = p.rows.map((x, k) => (x.from && x.from.row === r && x.from.col === col ? k : -1)).filter(k => k >= 0);
        const gone = new Set(hanging.flatMap(k => [...this.rowsBelow(k)]));
        if (gone.size && !(await Dialog.confirm({ title: "NET Architect", content: `<p>${gone.size} branch${gone.size > 1 ? "es" : ""} start${gone.size > 1 ? "" : "s"} behind this floor. Remove ${gone.size > 1 ? "them" : "it"} too?</p>`, defaultYes: false })))
            return false;
        row.floors.splice(i, 1);
        // branches behind later floors of this row move one floor to the left with them
        p.rows.forEach((x, k) => {
            if (gone.has(k) || !x.from || x.from.row !== r || x.from.col <= col)
                return;
            x.from.col--;
            x.start--;
        });
        if (!row.floors.length)
            gone.add(r);
        if (gone.size)
            this.dropRows(gone);
        else
            this.sel = { row: r, i: Math.max(0, Math.min(i, row.floors.length - 1)) };
        return true;
    }
    onChange(event) {
        const t = event.target, p = this.plan, f = this.floor;
        if (t.dataset.gen) {
            this.gen[t.dataset.gen] = t.type === "checkbox" ? t.checked : t.type === "number" ? Math.max(Number(t.min) || 0, Math.min(Number(t.max) || 99, Number(t.value) || 0)) : t.value;
            return;
        }
        if (t.dataset.plan) {
            const key = t.dataset.plan;
            if (key === "name")
                p.name = t.value;
            else if (key === "animated")
                p.animated = t.checked;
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
    onDrop(event) {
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
        else if (isDemonActor(actor))
            this.setDemon(f, data.uuid);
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
