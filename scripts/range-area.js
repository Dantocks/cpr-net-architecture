// Easy Net Arch – range of an Access Point and its area on the map (v2.7.0)
// Every Access Point has its own range (in metres, 0: off), set in "Access Point settings"; the options are only the defaults
// for new ones. The area is an ordinary measured template of Foundry around the Access Point: it can be changed or deleted
// with Foundry's own tools, and what counts is always the range. It moves and disappears with the Access Point.
import { MODULE, primaryGM } from "./support.js";
const AREA_FLAG = "apArea", AP_FLAG = "accessPoint";
/** the "Place Template" macro marks its templates with this flag: one on the Access Point is taken over, not doubled */
const MACRO_FLAG = "placeTemplate7x7";
export const AREA_COLORS = {
    red: ["Red", "#e53935"], orange: ["Orange", "#fb8c00"], yellow: ["Yellow", "#fdd835"], green: ["Green", "#43a047"],
    cyan: ["Cyan", "#00bcd4"], blue: ["Blue", "#1e88e5"], purple: ["Purple", "#8e24aa"], magenta: ["Magenta", "#ff2bd6"],
    white: ["White", "#ffffff"], black: ["Black", "#111111"],
};
export const AREA_CHOICES = { all: "Visible to players", gm: "GM only", off: "Don't show" };
const setting = (key) => game.settings.get(MODULE, key);
/** metres → by the rules (Core: 6 m, 8 m with a Range Upgrade) or a house rule */
const RANGES = { 4: "Homebrew", 6: "RAW", 8: "RAW", 10: "Homebrew", 12: "Homebrew" };
const RANGE_HINTS = { 8: "The Netrunner needs the Cyberdeck Range Upgrade." };
const hintOf = (range) => RANGE_HINTS[range] ?? "";
const defaultRange = () => {
    const value = String(setting("netApRange") ?? "6");
    return value === "off" ? 0 : Number(value === "custom" ? setting("netApRangeCustom") : value) || 0;
};
const isHex = (color) => /^#[0-9a-f]{6}$/i.test(String(color ?? ""));
const COLOR_CHOICES = { random: "Random", ...Object.fromEntries(Object.entries(AREA_COLORS).map(([key, [label]]) => [key, label])), custom: "Custom" };
/** the range of this Access Point in metres, 0: off (one that was never saved with a range of its own: the default) */
export function apRange(ap) {
    const own = ap?.flags?.[MODULE]?.[AP_FLAG]?.range;
    return Number.isFinite(own) ? own : defaultRange();
}
const isSquare = (scene) => scene?.grid?.type === CONST.GRID_TYPES.SQUARE;
const unitOf = (scene) => Number(scene?.grid?.distance) || 2;
/** a square grid counts squares: 7 × 7 squares of 2 m reach 6 m from the square in the middle */
const squaresOf = (scene, range) => 2 * Math.floor(range / unitOf(scene) + 1e-6) + 1;
const rangeLabel = (scene, range) => isSquare(scene) ? `${range} m (${squaresOf(scene, range)} × ${squaresOf(scene, range)})` : `${range} m`;

// ---------- the template ----------
const sizeOf = (scene) => Number(scene?.grid?.size) || 100;
/** the middle of the token; on a square grid the middle of the square the range is measured from */
function middle(token, at = {}) {
    const scene = token.parent, size = sizeOf(scene);
    const p = { x: (at.x ?? token._source.x) + (at.width ?? token.width ?? 1) * size / 2, y: (at.y ?? token._source.y) + (at.height ?? token.height ?? 1) * size / 2 };
    if (!isSquare(scene))
        return p;
    const cell = scene.grid.getTopLeftPoint(p);
    return { x: cell.x + size / 2, y: cell.y + size / 2 };
}
/** the position of a template with this middle (a "rect" starts at its corner, its distance is the diagonal) */
function placeAt(scene, template, m) {
    if (template.t !== "rect")
        return m;
    const length = template.distance / unitOf(scene) * sizeOf(scene), angle = Math.toRadians(template.direction);
    return { x: Math.round(m.x - length * Math.cos(angle) / 2), y: Math.round(m.y - length * Math.sin(angle) / 2) };
}
const ownArea = (token) => Array.from(token.parent?.templates ?? []).find(t => t.flags?.[MODULE]?.[AREA_FLAG] === token.id);
/** the template of this Access Point, else one of the macro exactly around it */
function areaOf(token) {
    const own = ownArea(token);
    if (own)
        return own;
    const m = middle(token);
    return Array.from(token.parent?.templates ?? []).find(t => t.t === "rect" && t.flags?.world?.[MACRO_FLAG] && !t.flags?.[MODULE]?.[AREA_FLAG]
        && (p => Math.abs(p.x - t.x) < 2 && Math.abs(p.y - t.y) < 2)(placeAt(token.parent, t, m)));
}
/** "Save": the template shows what the Access Point says – created, changed or deleted */
async function saveArea(token, { range, area, color }, before) {
    const scene = token.parent, old = areaOf(token);
    if (!range || area === "off") {
        if (old)
            await old.delete();
        return;
    }
    const n = squaresOf(scene, range);
    const shape = isSquare(scene) ? { t: "rect", distance: Math.hypot(n, n) * unitOf(scene), direction: 45 } : { t: "circle", distance: range, direction: 0 };
    const colors = Object.values(AREA_COLORS);
    // "Random" is thrown once, not at every Save
    const hex = AREA_COLORS[color]?.[1] ?? (isHex(color) ? color : old && before === "random" ? String(old.fillColor) : colors[Math.floor(Math.random() * colors.length)][1]);
    const data = { ...shape, ...placeAt(scene, shape, middle(token)), hidden: area === "gm", fillColor: hex, borderColor: hex, [`flags.${MODULE}.${AREA_FLAG}`]: token.id };
    if (old)
        await old.update(data);
    else
        await scene.createEmbeddedDocuments("MeasuredTemplate", [foundry.utils.expandObject(data)]);
}
/** "Remove Access Point" */
export async function removeArea(token) {
    await ownArea(token)?.delete();
}

// ---------- the fields in "Access Point settings" ----------
/** what the dialog starts with: the Access Point's own values, a new one the defaults */
function valuesOf(token, isAP) {
    const own = token.flags?.[MODULE]?.[AP_FLAG] ?? {}, there = areaOf(token);
    const hex = there && String(there.fillColor).toLowerCase();
    return {
        range: isAP ? apRange(token) : defaultRange(),
        // an Access Point from before v2.7.0 has no area – unless the macro's template is already there
        area: there ? (there.hidden ? "gm" : "all") : isAP ? own.area && !apRange(token) ? own.area : "off" : setting("netApArea"),
        color: own.color ?? (there && (Object.keys(AREA_COLORS).find(key => AREA_COLORS[key][1] === hex) ?? hex))
            ?? (setting("netApColor") === "custom" ? String(setting("netApColorCustom")) : setting("netApColor")),
    };
}
const optionsHTML = (choices, selected) => Object.entries(choices).map(([value, label]) => `<option value="${value}" ${value === selected ? "selected" : ""}>${label}</option>`).join("");
/** the range list: a <select> can't show the small RAW / Homebrew on the right */
function rangeList(scene, range) {
    const list = Object.entries(RANGES).map(([value, note]) => ({ value: Number(value), label: rangeLabel(scene, Number(value)), note }));
    if (range && !RANGES[range]) // a value from elsewhere stays selectable
        list.push({ value: range, label: rangeLabel(scene, range), note: "Homebrew" });
    list.sort((a, b) => a.value - b.value).push({ value: 0, label: "Off", note: "" });
    // the rules and "Off" first, the house rules fold out
    const homebrew = (o) => o.note === "Homebrew", rows = (part) => part.map(o => `<button type="button" role="option" data-value="${o.value}" aria-selected="${o.value === range}" title="${hintOf(o.value)}">${inside(o)}</button>`).join("");
    const inside = (o) => `<span>${o.label}</span><small>${o.note}</small>`;
    return `<div class="cprnet-ap-range"><input type="hidden" name="range" value="${range}">
        <button type="button" data-ap-range aria-haspopup="listbox" aria-expanded="false" title="${hintOf(range)}">${inside(list.find(o => o.value === range))}<i class="fas fa-chevron-down" inert></i></button>
        <div class="cprnet-ap-range-list" popover role="listbox" aria-label="Range">${rows(list.filter(o => !homebrew(o)))}<hr>
            <button type="button" data-ap-homebrew aria-expanded="false"><span>Show Homebrew options</span><i class="fas fa-chevron-down" inert></i></button><div data-ap-homebrew-rows hidden>${rows(list.filter(homebrew))}</div></div></div>`;
}
function activateRange(form, changed) {
    const box = form.querySelector(".cprnet-ap-range"), input = box.querySelector("input"), opener = box.querySelector("[data-ap-range]"), list = box.querySelector("[popover]");
    const rows = Array.from(list.querySelectorAll("[data-value]"));
    const more = list.querySelector("[data-ap-homebrew]"), extra = list.querySelector("[data-ap-homebrew-rows]");
    const place = () => {
        const at = opener.getBoundingClientRect(), high = list.offsetHeight;
        list.style.left = `${at.left}px`;
        list.style.width = `${at.width}px`;
        list.style.top = `${at.bottom + high > window.innerHeight ? Math.max(0, at.top - high) : at.bottom}px`;
    };
    const unfold = (open) => {
        extra.hidden = !open;
        more.setAttribute("aria-expanded", String(open));
        more.querySelector("span").textContent = open ? "Hide Homebrew options" : "Show Homebrew options";
    };
    more.addEventListener("click", () => { unfold(extra.hidden); place(); });
    const pick = (row) => {
        input.value = row.dataset.value;
        for (const r of rows)
            r.setAttribute("aria-selected", String(r === row));
        opener.querySelector("span").textContent = row.querySelector("span").textContent;
        opener.querySelector("small").textContent = row.querySelector("small").textContent;
        opener.title = row.title;
        list.hidePopover();
        opener.focus();
        changed();
    };
    list.addEventListener("beforetoggle", (event) => {
        // a chosen house rule is always in sight
        if (event.newState === "open")
            unfold(!!extra.querySelector('[aria-selected="true"]'));
    });
    list.addEventListener("toggle", (event) => {
        opener.setAttribute("aria-expanded", String(event.newState === "open"));
        if (event.newState === "open")
            place();
    });
    opener.popoverTargetElement = list;
    for (const row of rows)
        row.addEventListener("click", () => pick(row));
    // the dialog itself takes Enter as "Save" and Esc as "Close"
    box.addEventListener("keydown", (event) => {
        const open = list.matches(":popover-open");
        if (event.key === "Enter" || event.key === " " || (event.key === "Escape" && open))
            event.stopPropagation();
        if (event.key === "Escape" && open) {
            event.preventDefault();
            list.hidePopover();
            opener.focus();
        }
        const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
        if (!step)
            return;
        event.preventDefault();
        event.stopPropagation();
        if (!open)
            list.showPopover();
        const stops = Array.from(list.querySelectorAll("button")).filter(b => !b.closest("[hidden]")), now = stops.indexOf(document.activeElement);
        (now < 0 ? stops.find(r => r.getAttribute("aria-selected") === "true") : stops[Math.min(stops.length - 1, Math.max(0, now + step))])?.focus();
    });
}
export function areaFields(token, isAP) {
    const v = valuesOf(token, isAP), colorBefore = token.flags?.[MODULE]?.[AP_FLAG]?.color, own = isHex(v.color);
    const html = `<div class="form-group"><label>Range</label>${rangeList(token.parent, v.range)}</div>
    <div class="form-group" data-ap-area><label>Show on map</label><select name="area">${optionsHTML(AREA_CHOICES, v.area)}</select></div>
    <div class="form-group" data-ap-color><label>Colour</label><select name="color">${optionsHTML(COLOR_CHOICES, own ? "custom" : v.color)}</select><span class="cprnet-ap-swatch"></span><color-picker name="hex" value="${own ? v.color : AREA_COLORS[v.color]?.[1] ?? AREA_COLORS.cyan[1]}"></color-picker></div>`;
    const field = (form, name) => form.querySelector(`[name="${name}"]`);
    const show = (form) => {
        const range = Number(field(form, "range").value), color = field(form, "color").value;
        const swatch = form.querySelector(".cprnet-ap-swatch");
        for (const [name, off] of [["area", !range], ["color", !range || field(form, "area").value === "off"]]) {
            const row = form.querySelector(`[data-ap-${name}]`);
            row.inert = off;
            row.classList.toggle("cprnet-setting-off", off);
        }
        swatch.hidden = color === "custom";
        form.querySelector("color-picker").hidden = color !== "custom";
        swatch.classList.toggle("is-random", color === "random");
        swatch.style.background = AREA_COLORS[color]?.[1] ?? "";
    };
    return {
        html,
        activate: (form) => {
            show(form);
            activateRange(form, () => show(form));
            for (const name of ["area", "color"])
                field(form, name).addEventListener("change", () => {
                    // "Custom" starts with the colour that was chosen before
                    if (name === "color" && AREA_COLORS[field(form, "color").value])
                        form.querySelector("color-picker").value = AREA_COLORS[field(form, "color").value][1];
                    show(form);
                });
        },
        read: (form) => {
            const color = field(form, "color").value, picker = form.querySelector("color-picker");
            // typed and Enter pressed: the picker itself doesn't know the new code yet
            const hex = [picker.querySelector('input[type="text"]')?.value, picker.value].map(c => String(c ?? "").trim().toLowerCase()).find(isHex);
            return { range: Number(field(form, "range").value), area: field(form, "area").value, color: color !== "custom" ? color : hex ?? "random" };
        },
        save: (values) => saveArea(token, values, colorBefore),
    };
}

/** Game Settings: the same order in the list of the default range (Foundry sorts numbers by itself) */
export function sortRanges(select) {
    const by = (value) => Array.from(select.options).find(o => o.value === value), hr = () => document.createElement("hr");
    const of = (raw) => Object.keys(RANGES).filter(m => (RANGES[m] === "RAW") === raw).map(by);
    const all = [...of(true), by("off"), hr(), ...of(false)];
    if (!all.every(Boolean))
        return;
    // moving the options loses the selected one
    const value = select.value;
    select.append(...all);
    select.value = value;
}

export function registerRangeArea() {
    game.settings.register(MODULE, "netApRange", {
        name: "Default range",
        hint: "For new Access Points – each one has its own range in its Access Point settings. Farther away: no Jack In (the GM may allow it), and leaving the range during a run gives the GM an \"Out of range\" card. The squares are for scenes with 2 m per square.",
        scope: "world", config: true, type: String, default: "6", choices: { ...Object.fromEntries(Object.entries(RANGES).map(([m, note]) => [m, `${m} m (${Number(m) + 1} × ${Number(m) + 1}) – ${note}`])), off: "Off" },
    });
    // v2.6.7 had a free value here: now the closest one of the list
    game.settings.register(MODULE, "netApRangeCustom", { scope: "world", config: false, type: Number, default: 10 });
    Hooks.once("ready", async () => {
        if (primaryGM()?.id !== game.user?.id || setting("netApRange") !== "custom")
            return;
        const old = Number(setting("netApRangeCustom")) || 10;
        const next = Object.keys(RANGES).reduce((a, b) => Math.abs(b - old) < Math.abs(a - old) ? b : a);
        await game.settings.set(MODULE, "netApRange", next);
        if (Number(next) !== old)
            ui.notifications.info(`Easy Net Arch: the custom range of ${old} m is now ${next} m – see "Default range" in the settings.`, { permanent: true });
    });
    game.settings.register(MODULE, "netApArea", {
        name: "Default: show on map",
        hint: "For new Access Points: the range as a measured template around the Access Point. \"Visible to players\" also shows them where a hidden Access Point is.",
        scope: "world", config: true, type: String, default: "gm", choices: AREA_CHOICES,
    });
    game.settings.register(MODULE, "netApColor", {
        name: "Default colour",
        hint: "For new Access Points: the colour of the template.",
        scope: "world", config: true, type: String, default: "random", choices: COLOR_CHOICES,
    });
    game.settings.register(MODULE, "netApColorCustom", {
        name: "Default custom colour",
        hint: "Used when the default colour is set to \"Custom\".",
        scope: "world", config: true, type: new foundry.data.fields.ColorField({ nullable: false, initial: "#00bcd4" }), default: "#00bcd4",
    });
    // the area goes along with its Access Point
    Hooks.on("updateToken", (doc, changes) => {
        if (!["x", "y", "width", "height"].some(key => key in (changes ?? {})) || primaryGM()?.id !== game.user?.id || !doc.flags?.[MODULE]?.[AP_FLAG]?.scene)
            return;
        const area = ownArea(doc);
        if (area)
            void area.update(placeAt(doc.parent, area, middle(doc))).catch(error => console.error(MODULE, "range area", error));
    });
    Hooks.on("deleteToken", (doc) => {
        if (primaryGM()?.id === game.user?.id && doc.flags?.[MODULE]?.[AP_FLAG])
            void removeArea(doc).catch(error => console.error(MODULE, "range area", error));
    });
}
