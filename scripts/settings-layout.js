// Easy Net Arch – the module's settings in categories that open and close (v2.6.4)
// Foundry lists all settings of a module one below the other. Here the finished rows are moved into <details> of the same
// form, so saving and resetting work as before. Its search looks at every ".form-group": the category goes along in a
// hidden [data-searchable], and categories with hits open while searching.
import { MODULE } from "./support.js";
import { sortRanges } from "./range-area.js";
const OPEN = "settingsOpen";
const GROUPS = [
    { id: "access", title: "Access Points & Breacher", icon: "fa-plug", about: "Defaults, Scene Tools, Hack Agent",
        keys: ["netApRange", "netApArea", "netApColor", "netApColorCustom", "netSceneToolsAP", "agentHack"] },
    { id: "architect", title: "NET Architect", icon: "fa-network-wired", about: "Background of new scenes",
        keys: ["netArchBackground"] },
    { id: "actions", title: "NET Actions", icon: "fa-stopwatch", about: "When they count, who may change them",
        keys: ["netCountOnlyInCombat", "netActionsGmOnly"] },
    { id: "rules", title: "Black ICE, Programs & Pathfinder", icon: "fa-skull", about: "What the module does by itself",
        keys: ["netAutoLyingInWait", "netIceNextRound", "netProgramLocks", "netPathfinderReveal"] },
    { id: "quiet", title: "Going Quiet", icon: "fa-user-secret", about: "Stealth Netrunning",
        keys: ["netGoingQuiet", "netStealthCardsPrivate", "netQuietHiddenMode"] },
    { id: "window", title: "Colours", icon: "fa-palette", about: "Frame around the active token",
        keys: ["netActiveColor", "netPulseColor"] },
];
/** a setting nobody has sorted in yet */
const OTHER = { id: "other", title: "Other", icon: "fa-gear", about: "" };
/** greyed out as long as they have no effect */
const checked = (key) => (rows) => rows.get(key)?.querySelector('input[type="checkbox"]')?.checked ?? true;
const chosen = (key, value) => (rows) => (rows.get(key)?.querySelector("select")?.value ?? value) === value;
const not = (key, value) => (rows) => rows.get(key)?.querySelector("select")?.value !== value;
const shown = (rows) => not("netApRange", "off")(rows) && not("netApArea", "off")(rows);
const NEEDS = { netApArea: not("netApRange", "off"), netApColor: shown, netApColorCustom: (rows) => shown(rows) && chosen("netApColor", "custom")(rows),
    netStealthCardsPrivate: checked("netGoingQuiet"), netQuietHiddenMode: checked("netGoingQuiet") };
function rowsOf(section) {
    const rows = new Map(), prefix = `${MODULE}.`;
    for (const control of section.querySelectorAll(`[name^="${prefix}"], button[data-key^="${prefix}"]`)) {
        const key = (control.getAttribute("name") ?? control.dataset.key).slice(prefix.length), row = control.closest(".form-group");
        if (row && !rows.has(key))
            rows.set(key, row);
    }
    return rows;
}
function arrange(root) {
    const section = root.querySelector(`section[data-category="${MODULE}"]`);
    if (!section || section.querySelector(".cprnet-settings-group"))
        return;
    const rows = rowsOf(section), left = new Set(rows.keys()), opened = new Set(game.settings.get(MODULE, OPEN));
    if (!rows.size)
        return;
    const range = rows.get("netApRange")?.querySelector("select");
    if (range)
        sortRanges(range);
    const query = () => !!root.querySelector("input[type=search]")?.value.trim();
    const groups = [];
    const add = (group, keys) => {
        const own = keys.filter(key => rows.has(key));
        if (!own.length)
            return;
        const box = document.createElement("details");
        box.className = "cprnet-settings-group";
        box.dataset.group = group.id;
        box.open = opened.has(group.id);
        const head = document.createElement("summary");
        head.innerHTML = `<i class="fa-solid ${group.icon} cprnet-settings-icon" aria-hidden="true"></i><strong>${group.title}</strong><small>${group.about}</small><i class="fa-solid fa-chevron-down cprnet-settings-arrow" aria-hidden="true"></i>`;
        head.addEventListener("click", () => {
            // the state is still the old one; what the search has opened is not remembered
            if (query())
                return;
            opened[box.open ? "delete" : "add"](group.id);
            void game.settings.set(MODULE, OPEN, [...opened]);
        });
        box.append(head);
        for (const key of own) {
            left.delete(key);
            const search = document.createElement("span");
            search.dataset.searchable = "";
            search.hidden = true;
            search.textContent = `NET ${group.title}`;
            rows.get(key).append(search);
            box.append(rows.get(key));
        }
        groups.push({ box, id: group.id, rows: own.map(key => rows.get(key)) });
    };
    const anchor = document.createComment("cprnet");
    rows.values().next().value.before(anchor);
    for (const group of GROUPS)
        add(group, group.keys);
    add(OTHER, [...left]);
    anchor.replaceWith(...groups.map(group => group.box));
    const grey = () => {
        for (const [key, test] of Object.entries(NEEDS)) {
            const row = rows.get(key);
            if (!row)
                continue;
            row.inert = !test(rows);
            row.classList.toggle("cprnet-setting-off", row.inert);
        }
    };
    grey();
    section.addEventListener("change", grey);
    const search = () => {
        for (const { box, id, rows: own } of groups) {
            const hits = own.some(row => !row.hidden);
            box.hidden = !hits;
            box.open = query() ? hits : opened.has(id);
        }
    };
    const observer = new MutationObserver(search);
    for (const row of rows.values())
        observer.observe(row, { attributes: true, attributeFilter: ["hidden"] });
    if (query())
        search();
}
export function registerSettingsLayout() {
    game.settings.register(MODULE, OPEN, { scope: "client", config: false, type: Array, default: [] });
    Hooks.on("renderSettingsConfig", (_app, element) => {
        try {
            arrange(element);
        }
        catch (error) {
            console.error(MODULE, "settings", error);
        }
    });
}
