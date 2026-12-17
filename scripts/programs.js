// NET Architecture – programs of a Netrunner in the NET (v1.6.0 · v1.10.0 · v1.10.4)
//  · right-click menu of a Netrunner token: "Programs" dropdown – every installed program, the rezzed ones on top,
//    a click rezzes / derezzes it (1 NET Action each, with the same limit check as the other NET Actions)
//  · a player rezzing / derezzing on the character sheet while his Netrunner is in the NET: counted the same way
//    (GM changes and module effects – Poison, Shield, Asp, REZ to 0, Undo, Jack In – never count)
//  · hover text of NPC Netrunners in the NET window: their rezzed programs with REZ / DEF
//  · v1.10.0: locked for the rest of the run (option): a Defender (Armor, Flak, Shield) once it was rezzed and derezzed
//    again ("each copy can only be used once per Netrun", CP:R p. 202) and a program destroyed by the rules (Asp,
//    Dragon / Sabertooth / Killer at REZ 0, Poison Flatline). Players can't rez it (menu or sheet), the GM is asked.
//    A new Jack In starts without locks.
import { MODULE, Dialog, canSpendNetActions, spendNetActions, netActionsLimit, netActionsOf, combatOf, countsNow, programLock, setProgramLock, programLocksOn } from "./support.js";
import { installedPrograms, progRez, numberAt } from "./net-actions.js";
const RUN_FLAG = "netrun";
/** the Defenders with "each copy can only be used once per Netrun" */
const DEFENDER = /\b(armou?r|flak|shield)\b/i;
const programDef = (p) => numberAt(p, ["system.def", "system.defense", "system.stats.def"]) ?? 0;
/** installed programs (on the equipped Cyberdeck) – an NPC without "installed" marks: every program it has */
export function programsOf(actor) {
    const installed = installedPrograms(actor);
    if (installed.length)
        return installed;
    return Array.from(actor?.items ?? []).filter(i => String(i.type) === "program");
}
const stats = (p) => { const rez = progRez(p); return `${Number.isFinite(rez) ? `REZ ${rez} · ` : ""}DEF ${programDef(p)}`; };
/** hover text: the rezzed programs */
export function rezzedText(actor) {
    const list = programsOf(actor).filter(p => p.system?.isRezzed);
    return list.length ? `Rezzed: ${list.map(p => `${p.name} (${stats(p)})`).join(", ")}` : "No programs rezzed";
}
/** derezzing this program uses it up for the rest of the run (the primary GM's client saves the lock) */
const locksWhenDerezzed = (token, p) => programLocksOn() && !!game.users?.activeGM && DEFENDER.test(String(p.name))
    && !!foundry.utils.getProperty(token, `flags.${MODULE}.${RUN_FLAG}`);
/** one entry of the Programs dropdown */
function programEntry(token, p, justUsed = false) {
    const on = !!p.system?.isRezzed, rez = progRez(p), dead = !on && Number.isFinite(rez) && rez <= 0;
    // v1.10.0: locked for this run – players can't rez it, the GM is asked
    // v2.0.2: justUsed – derezzed a moment ago, the primary GM's client is still saving the lock
    const lock = !on ? programLock(token, p.id) ?? (justUsed ? "used" : undefined) : undefined, gm = !!game.user?.isGM;
    const why = lock ? lockText(p.name, lock) : "";
    // v1.10.3: short line – only REZ (current, "/max" when damaged); DEF and the full state are in the hover text.
    // The group and highlight already show rezzed / derezzed; only "used" / "destroyed" are named.
    const rezMax = Number(p.system?.rez?.max), rezShort = Number.isFinite(rez) ? `REZ ${rez}/${Number.isFinite(rezMax) && rezMax > 0 ? rezMax : rez}` : "";   // v1.10.4: always current/max
    const state = lock ? (/^destroyed/.test(lock) ? "destroyed" : "used") : "";
    return { label: p.name, sub: [rezShort, state].filter(Boolean).join(" · "),
        // v1.10.1: the program's own icon instead of the toggle (lock: small padlock on it), no link on the name
        icon: on ? "fa-toggle-on" : "fa-toggle-off", img: p.img, locked: !!lock, program: true, openItem: () => token.actor?.items?.get(p.id)?.sheet?.render(true), active: on, disabled: dead || (!!lock && !gm), keepOpen: true,
        title: `${dead ? `${p.name}: REZ 0 – it can't be rezzed` : lock ? (gm ? `${why} – GM: click to rez anyway` : why) : `${on ? "Derez" : "Rez"} ${p.name} – 1 NET Action`}\n${stats(p)} · ${on ? "rezzed" : "derezzed"}`,
        // the menu stays open: the entry is replaced by its new state
        run: async () => { await toggleProgram(token, p.id); const fresh = token.actor?.items?.get(p.id); return fresh ? programEntry(token, fresh, on && !fresh.system?.isRezzed && locksWhenDerezzed(token, fresh)) : undefined; } };
}
/** the menu items: one dropdown "Programs" (rezzed first) */
export function programItems(token) {
    const actor = token?.actor;
    const list = programsOf(actor).sort((a, b) => (Number(!!b.system?.isRezzed) - Number(!!a.system?.isRezzed)) || String(a.name).localeCompare(String(b.name)));
    const summary = () => { const all = programsOf(token?.actor); return `Programs (${all.filter(p => p.system?.isRezzed).length} rezzed · ${all.length} installed)`; };
    const children = list.length ? list.map(p => programEntry(token, p)) : [{ label: "No programs installed", icon: "fa-ban", disabled: true }];
    return [{ dropdown: true, label: summary(), summary, icon: "fa-microchip", children }];
}
/** v1.9.0: what the notification says about the NET Action – out of combat (option "count only in combat") none is counted */
const actionNote = (token) => countsNow(token) ? "(1 NET Action)" : "– not in combat, no NET Action counted";
/** why a locked program can't be rezzed */
const lockText = (name, lock) => /^destroyed/.test(lock)
    ? `${name}: ${lock} this Netrun – it can't be rezzed until you jack in again`
    : `${name}: already used this Netrun (each copy only once per Netrun) – rez another copy`;
/** GM: a locked program – rez it anyway? */
const askOverride = (name, lock) => Dialog.confirm({ title: `${name} is locked`, defaultYes: false,
    content: `<p>${foundry.utils.escapeHTML?.(lockText(name, lock)) ?? lockText(name, lock)}.</p><p>Rez it anyway?</p>` });
/** rez / derez from the menu: 1 NET Action (limit check first) */
export async function toggleProgram(token, id) {
    const program = token?.actor?.items?.get(id);
    if (!program)
        return;
    if (!token.actor.isOwner)
        return void ui.notifications.warn(`You do not own ${token.name}.`);
    const on = !program.system?.isRezzed;
    // v1.10.0: locked for this run
    const lock = on ? programLock(token, program.id) : undefined;
    if (lock && !game.user?.isGM)
        return void ui.notifications.warn(lockText(program.name, lock));
    if (lock && !await askOverride(program.name, lock))
        return;
    if (!(await canSpendNetActions(token, 1, `${on ? "Rez" : "Derez"} ${program.name}`)))
        return;
    // v2.1.2: cprnetRun – the run this click belongs to (the same Netrunner may still stand in another architecture);
    // nothing is counted or reported when the update did not go through
    if (!await program.update({ "system.isRezzed": on }, { cprnetCounted: true, cprnetLockOk: !!lock, cprnetRun: token.uuid }))
        return;
    await spendNetActions(token, 1);
    ui.notifications.info(`${token.name}: ${program.name} ${on ? "rezzed" : "derezzed"} ${actionNote(token)}.`);
}
/** the NET token an actor runs with right now (jacked in). uuid: the token the change came from (right-click menu) – only
 *  its run counts. Otherwise (sheet, effects) the latest Jack In: a Netrunner may still stand in an older architecture. */
function runningToken(actor, uuid) {
    if (!actor)
        return undefined;
    const runOf = (t) => foundry.utils.getProperty(t ?? {}, `flags.${MODULE}.${RUN_FLAG}`);
    const from = uuid ? fromUuidSync(uuid) : undefined;
    if (from)
        return runOf(from) ? from : undefined;
    if (actor.isToken)
        return runOf(actor.token) ? actor.token : undefined;
    let latest;
    for (const scene of game.scenes ?? [])
        for (const t of scene.tokens ?? [])
            if (t.actorLink && t.actorId === actor.id && runOf(t) && (!latest || (Number(runOf(t).since) || 0) > (Number(runOf(latest).since) || 0)))
                latest = t;
    return latest;
}
export function registerPrograms() {
    game.settings.register(MODULE, "netProgramLocks", {
        name: "NET: programs once per Netrun / destroyed until the next Jack In",
        hint: "Armor, Flak and Shield: each copy can only be used once per Netrun (CP:R p. 202) – once rezzed and derezzed again it is locked for the rest of the run. A program destroyed by the rules (Asp; Dragon, Sabertooth, Killer at REZ 0; Poison Flatline) is locked too. Players can't rez a locked program, the GM is asked. A new Jack In starts without locks.",
        scope: "world", config: true, type: Boolean, default: true,
    });
    // v1.10.0: a locked program rezzed on the sheet – players: blocked; GM: asked (then rezzed by the module)
    Hooks.on("preUpdateItem", (item, changes, options, userId) => {
        if (userId !== game.user?.id || options?.cprnetLockOk || options?.cprnetModule || String(item.type) !== "program" || !programLocksOn())
            return;
        if (foundry.utils.getProperty(changes ?? {}, "system.isRezzed") !== true || item.system?.isRezzed)
            return;
        const token = runningToken(item.parent, options?.cprnetRun), lock = programLock(token, item.id);
        if (!lock)
            return;
        if (!game.user?.isGM) {
            ui.notifications.warn(lockText(item.name, lock));
            return false;
        }
        void askOverride(item.name, lock).then(ok => { if (ok)
            return item.update({ "system.isRezzed": true }, { cprnetLockOk: true }); }).catch(error => console.error(MODULE, "lock", error));
        return false;
    });
    // primary GM: a Defender derezzed during a run is used up (once per Netrun); rezzed again (GM / Undo): free again
    Hooks.on("updateItem", (item, changes, options) => {
        if (!game.user?.isGM || game.users?.activeGM?.id !== game.user.id || String(item.type) !== "program" || options?.cprnetJackIn)
            return;
        const next = foundry.utils.getProperty(changes ?? {}, "system.isRezzed");
        if (next === undefined)
            return;
        const token = runningToken(item.parent, options?.cprnetRun);
        if (!token)
            return;
        const lock = programLock(token, item.id);
        if (next && lock)
            void setProgramLock(token, item.id, null).catch(() => { });
        else if (!next && !lock && DEFENDER.test(String(item.name)))
            void setProgramLock(token, item.id, "used").catch(() => { });
    });
    // a player rezzes / derezzes on the sheet while his Netrunner is in the NET: 1 NET Action (blocked when none is left)
    Hooks.on("preUpdateItem", (item, changes, options, userId) => {
        if (game.user?.isGM || userId !== game.user?.id || options?.cprnetCounted || options?.cprnetModule || String(item.type) !== "program")
            return;
        const next = foundry.utils.getProperty(changes ?? {}, "system.isRezzed");
        if (next === undefined || !!next === !!item.system?.isRezzed)
            return;
        const token = runningToken(item.parent, options?.cprnetRun);
        if (!token)
            return;
        const max = netActionsLimit(token), used = netActionsOf(token);
        if (max && used + 1 > max && combatOf(token)) {
            ui.notifications.warn(`${token.name} has no NET Actions left this round (${used}/${max}) – ${item.name} stays ${item.system?.isRezzed ? "rezzed" : "derezzed"}.`);
            return false;
        }
        void spendNetActions(token, 1);
        ui.notifications.info(`${token.name}: ${item.name} ${next ? "rezzed" : "derezzed"} ${actionNote(token)}.`);
    });
}
