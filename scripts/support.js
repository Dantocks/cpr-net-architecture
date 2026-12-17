/* Helpers the NET architecture took from Pneuma's Combat Tools – reduced to what Netrunning needs,
 * without the rest of the Combat Tools – plus the few places where Foundry V13 needs a common way. */
export const MODULE = "cpr-net-architecture";

/** the active GM with the lowest id does the work that needs GM rights (socket requests) */
export function primaryGM() {
    return game.users?.filter(user => user.active && user.isGM).sort((a, b) => a.id.localeCompare(b.id))[0];
}
export const escapeHTML = (value) => String(value ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// ---------- Foundry V13 ----------
/** the small dialogs are still V1 windows (under their new address); V13 draws those in the light theme – ours stay dark */
export class Dialog extends foundry.appv1.api.Dialog {
    constructor(data, options = {}) {
        super(data, { ...options, classes: [...(options.classes ?? ["dialog"]), "themed", "theme-dark", "cprnet-dialog"] });
    }
}
/** hooks pass an HTMLElement (never use [0] on it: a <form> returns its first field); V1 windows still pass jQuery */
export const elementOf = (html) => html instanceof HTMLElement ? html : html?.[0];
/** open / close the Token HUD for a token – not hud.bind(): the Combat Tools refuse tokens without an actor there */
export function toggleTokenHUD(token) {
    const hud = canvas.tokens?.hud;
    if (!hud)
        return;
    const job = hud.object === token ? hud.close() : hud.render({ force: true, position: true, object: token });
    void Promise.resolve(job).catch(error => console.error(MODULE, "Token HUD", error));
}
/** update options for moves by the module: V13 stops a token at walls also when its position is set directly */
export const freeMove = (ids, options = {}) => ({
    ...options,
    movement: Object.fromEntries([ids].flat().map(id => [id, { constrainOptions: { ignoreWalls: true, ignoreCost: true } }])),
});

// ---------- Cyberpunk RED rolls (system 0.93+: every CPR roll is a Foundry roll) ----------
/** a module file of the running system (also when the system is loaded from a CDN, e.g. on The Forge) */
export function systemModuleURL(path) {
    const systemPath = "/systems/cyberpunk-red-core/";
    for (const script of Array.from(globalThis.document?.querySelectorAll?.("script[type='module'][src]") ?? [])) {
        const url = new URL(script.src);
        if (url.pathname.includes(systemPath) && url.pathname.endsWith("/cpr.js"))
            return new URL(path, url).href;
    }
    for (const entry of globalThis.performance?.getEntriesByType("resource") ?? []) {
        const url = new URL(entry.name);
        if (url.pathname.includes(systemPath) && url.pathname.endsWith("/" + path))
            return entry.name;
    }
    return foundry.utils.getRoute(systemPath.slice(1) + path);
}
/** roll a CPR roll – the system shows no 3D dice here, they are shown later with the card (showSavedDice) */
export async function rollHidden(roll) {
    await roll.roll();
}
export function diceJSON(roll) {
    return [JSON.stringify((roll._tableRoll ?? roll).toJSON())];
}
/** show saved dice with Dice So Nice, as the user who rolled (without Dice So Nice: nothing to show) */
export async function showSavedDice(dice, mode, userId, audience) {
    if (!game.dice3d?.showForRoll || !game.user)
        return;
    const user = (userId ? game.users?.get(userId) : undefined) ?? game.user;
    const gms = Array.from(game.users ?? []).filter(u => u.isGM).map(u => u.id);
    // who sees them – null: everybody. "gmonly": only the GMs (Going Quiet: hidden GM rolls)
    const recipients = audience ? audience.whisper
        : mode === "gmonly" || mode === "blindroll" ? gms
            : mode === "gmroll" ? [...new Set([...gms, user.id])]
                : mode === "selfroll" ? [user.id] : null;
    const blind = !!recipients && !recipients.includes(game.user.id);
    await Promise.all(dice.map(json => game.dice3d.showForRoll(Roll.fromJSON(json), user, true, recipients, blind)));
}
/** the system's own roll card for a roll */
const rollIds = new WeakMap();
export async function nativeCard(roll) {
    roll.criticalCard = roll.wasCritical();
    roll.diceHTML = await (roll._tableRoll ?? roll).render();
    let id = rollIds.get(roll);
    if (!id) { id = foundry.utils.randomID(); rollIds.set(roll, id); }
    const html = await foundry.applications.handlebars.renderTemplate(roll.rollCard, roll);
    return html.replace(/^(\s*<[\w-]+)/, `$1 data-cprnet-roll-result="${id}"`);
}

// ---------- card look ----------
export function rollOutcomeClass(won) {
    return won === undefined ? "" : won ? "cprnet-roll-winner" : "cprnet-roll-loser";
}
export function attackHeading(title, tag = "h3") {
    return '<' + tag + ' class="cprnet-attack-name" title="' + escapeHTML(title) + '">' + escapeHTML(title) + '</' + tag + '>';
}

// ---------- status effects (e.g. "Unconscious" after Black ICE damage) ----------
export async function applyCombatStatus(actor, id) {
    await actor?.toggleStatusEffect?.(id, { active: true });
}

// ---------- NET Actions counter (per Netrunner token in the NET scene) ----------
export const ACTIONS_FLAG = "netActions";
/** the started combat this Netrunner takes part in – its NET token or its body in meat space (the token it jacked in
 *  from) is a combatant. Another combat somewhere else does not count. */
export function combatOf(token) {
    if (!token)
        return undefined;
    const source = foundry.utils.getProperty(token, `flags.${MODULE}.netrun.source`);
    for (const combat of Array.from(game.combats ?? [])) {
        if (!combat.started)
            continue;
        const hit = Array.from(combat.combatants ?? []).some(cb => cb.tokenId === token.id || (source && cb.token?.uuid === source)
            || (token.actorLink && cb.actorId && cb.actorId === token.actorId && cb.token?.actorLink));
        if (hit)
            return combat;
    }
    return undefined;
}
/** option "NET: count only in combat": NET Actions and Sword / Banhammer uses are only counted while the Netrunner is in a
 *  started combat (off: always counted, back to 0 every new round) */
export function countsNow(token) {
    let only = true;
    try {
        only = game.settings.get(MODULE, "netCountOnlyInCombat") !== false;
    }
    catch { /* not registered yet */ }
    return !only || !!combatOf(token);
}
/** NET Actions per Turn by Interface rank (Core p. 199): 1–3 → 2, 4–6 → 3, 7–9 → 4, 10 → 5 (0 = no Interface) –
 *  a Demon has its own number on its sheet */
export function netActionsMax(actor) {
    if (String(actor?.type) === "demon")
        return Math.max(0, Number(actor.system?.stats?.actions) || 0);
    const roles = actor?.itemTypes?.role ?? [];
    const role = roles.find((r) => r.id === actor?.system?.roleInfo?.activeNetRole) ?? roles.find((r) => /netrunner/i.test(String(r.name)));
    const rank = Number(role?.system?.rank ?? 0) || 0;
    return rank <= 0 ? 0 : rank <= 3 ? 2 : rank <= 6 ? 3 : rank <= 9 ? 4 : 5;
}
/** Vrizzbolt: NET Actions lowered on the Netrunner's next turn – { pending: hit this round, active: this round } */
export const PENALTY_FLAG = "netActionsPenalty";
export const netActionsPenaltyOf = (doc) => foundry.utils.getProperty(doc, `flags.${MODULE}.${PENALTY_FLAG}`) ?? {};
/** NET Actions this Netrunner has this round: by Interface rank, minus an active Vrizzbolt penalty (minimum 2) */
export function netActionsLimit(doc) {
    const base = netActionsMax(doc?.actor);
    const penalty = Number(netActionsPenaltyOf(doc).active ?? 0) || 0;
    return base && penalty ? Math.min(base, Math.max(2, base - penalty)) : base;
}
export const netActionsOf = (doc) => Math.max(0, Number(foundry.utils.getProperty(doc, `flags.${MODULE}.${ACTIONS_FLAG}`) ?? 0) || 0);
/** before a NET Action: enough left this round? Only while a combat is running (outside one there are no turns).
 *  Player: a message, the action does not happen. GM: the same, with the option to go on anyway. */
export async function canSpendNetActions(runner, cost, label) {
    const max = netActionsLimit(runner), used = netActionsOf(runner);
    if (!max || used + cost <= max || !combatOf(runner))
        return true;
    const text = `${runner.name} has no NET Actions left this round (${used}/${max})${cost > 1 ? ` – ${label} needs ${cost}` : ""}.`;
    if (!game.user?.isGM) {
        ui.notifications.warn(text);
        return false;
    }
    return Dialog.confirm({
        title: "NET Actions used up",
        content: `<p>${foundry.utils.escapeHTML?.(text) ?? text}</p><p>Use <strong>${foundry.utils.escapeHTML?.(label) ?? label}</strong> anyway?</p>`,
        yes: () => true, no: () => false, defaultYes: false,
        options: { classes: ["dialog", "cprnet-netactions-dialog"] },
    });
}
/** after a NET Action: count it on the Netrunner's token */
export async function spendNetActions(runner, cost) {
    if (!runner || !cost || !countsNow(runner)) return;
    try { await runner.update({ [`flags.${MODULE}.${ACTIONS_FLAG}`]: netActionsOf(runner) + cost }); }
    catch (error) { console.warn(MODULE, "NET Actions counter", error); }
}

// ---------- v1.10.0: programs locked for the rest of a run (Defenders once per Netrun, destroyed programs) ----------
/** option "NET: programs once per Netrun / destroyed until the next Jack In" */
export function programLocksOn() {
    try {
        return game.settings.get(MODULE, "netProgramLocks") !== false;
    }
    catch {
        return true;
    }
}
/** why this program can't be rezzed again in this run ("used" · "destroyed (Asp)") – undefined: free */
export function programLock(token, programId) {
    if (!token || !programId || !programLocksOn())
        return undefined;
    return foundry.utils.getProperty(token, `flags.${MODULE}.netrun.locks.${programId}`) || undefined;
}
/** GM: lock / unlock a program for this run (stored on the NET token – a new Jack In starts without locks) */
export async function setProgramLock(token, programId, reason) {
    // only jacked-in Netrunners (an NPC Netrunner of the architecture has no run – and must not get one)
    if (!token || !programId || !game.user?.isGM || !foundry.utils.getProperty(token, `flags.${MODULE}.netrun`))
        return;
    const now = foundry.utils.getProperty(token, `flags.${MODULE}.netrun.locks.${programId}`);
    if (reason ? now === reason : !now)
        return;
    await token.update(reason ? { [`flags.${MODULE}.netrun.locks.${programId}`]: reason } : { [`flags.${MODULE}.netrun.locks.-=${programId}`]: null });
}
