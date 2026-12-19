/** v2.3.0: hacking Agents with a Breacher (All About Agents DLC / Tales of the RED: Hope Reborn p. 178–179).
 *  Right-click another token → "Hack Agent": anyone with a Breacher rolls TECH + Electronics/Security Tech, the GM sets the
 *  Agent's quality (the DV) on the card, a successful hacker implants one command. No NET architecture involved. */
import { MODULE, Dialog, elementOf, escapeHTML as esc, primaryGM, showSavedDice, rollOutcomeClass, attackHeading } from "./support.js";
import { button, section, side, netrunnerRank, skillCheck } from "./net-actions.js";
import { bodyDistance, isAccessPoint, netScenes } from "./access-point.js";

const CHANNEL = "module.cpr-net-architecture";
const CARD = "agentHack", DOORS = "agentBackdoors", DAY = 86400;
const RANGE = 20, HACK_ROUNDS = 20;
const QUALITY = { poor: { label: "Poor Quality", dv: 17 }, standard: { label: "Standard Quality", dv: 21 }, excellent: { label: "Excellent Quality", dv: 24 } };
const COMMANDS = {
    basic: { label: "Basic Function", time: "3 seconds (1 Round)", rounds: 1, list: { ring: "Play a notification tone", light: "Turn the flashlight on", mute: "Mute the Agent", off: "Turn the Agent off" } },
    core: { label: "Core Function", time: "1 minute (20 Rounds)", rounds: 20, list: { app: "Run an app", call: "Place a call", file: "Upload / download a file" } },
    secure: { label: "Secure Function", time: "5 minutes (100 Rounds)", rounds: 100, list: { lock: "Lock the user out", locate: "Send its location to the Breacher (24 h)", listen: "Listen in on calls and CitiNet (24 h)", backdoor: "Install a backdoor (24 h)" } },
};
const itemsOf = (actor) => Array.from(actor?.items ?? []);
const hasBreacher = (actor) => itemsOf(actor).some(i => String(i.type) === "gear" && /\bbreacher\b/i.test(String(i.name)));
const enabled = () => { try {
    return game.settings.get(MODULE, "agentHack") !== false;
}
catch {
    return false;
} };
const cardOf = (message) => foundry.utils.getProperty(message, `flags.${MODULE}.${CARD}`);

/** who hacks: the selected token with a Breacher – nothing selected: the user's own character in this scene, for a player
 *  without one any token they own */
function hackerFor(target) {
    const selected = canvas.tokens?.controlled ?? [];
    const mine = (t) => !!game.user?.character && t.actor?.id === game.user.character.id, all = canvas.tokens?.placeables ?? [];
    const pool = selected.length ? selected : [...all.filter(mine), ...(game.user?.isGM ? [] : all.filter(t => !mine(t)))];
    return pool.find(t => t !== target && t.actor?.isOwner && hasBreacher(t.actor));
}
/** "Hack Agent" is offered on every person, whether they carry an Agent or not – the menu must not give that away */
export function hackTarget(token) {
    return enabled() && !!token?.actor && ["character", "mook"].includes(String(token.actor.type))
        && !netScenes().some(s => s.id === token.document.parent?.id) && !!hackerFor(token);
}
/** the Agents on a sheet (GM): external ones can be hacked, Internal Agents cannot */
function agentsOf(actor) {
    const out = [];
    for (const i of itemsOf(actor)) {
        const name = String(i.name), text = String(i.system?.description?.value ?? "").replace(/<[^>]+>/g, " ").replace(/@UUID\[[^\]]*\]\{([^}]*)\}/g, "$1").replace(/\s+/g, " ");
        if (/\bbreacher\b/i.test(name))
            continue;
        const agent = /\bagent\b/i.test(name) || /\b(poor|standard|excellent)\s+quality\s+(agent|smart)/i.test(text);
        if (String(i.type) === "cyberware" && /\bagent\b/i.test(name))
            out.push({ name, internal: true });
        else if (String(i.type) === "gear" && agent) {
            const found = /\b(poor|standard|excellent)(?:\s+quality)?\b/i.exec(name) ?? /\b(poor|standard|excellent)\s+quality\b/i.exec(text);
            out.push({ name, quality: found ? found[1].toLowerCase() : "standard" });
        }
    }
    return out;
}
/** the Interface Rank counts when a Crunch Whistle sits in the equipped Cyberdeck */
function crunchWhistle(actor) {
    const items = itemsOf(actor), whistles = items.filter(i => /crunch\s*whistle/i.test(String(i.name))).map(i => i.id);
    const inDeck = items.some(d => String(d.type) === "cyberdeck" && d.system?.equipped === "equipped"
        && (d.system?.installedItems?.list ?? []).some(x => whistles.includes(String(x?.id ?? x))));
    const rank = inDeck ? netrunnerRank(actor) : null;
    return rank ? [{ value: rank, source: "Interface (Crunch Whistle)" }] : [];
}
const now = () => Number(game.time?.worldTime) || 0;
/** the hacker behind a backdoor: the actor – an unlinked token has only itself */
const doorKey = (doc) => (doc.actorLink ? doc.actorId : doc.id);
const backdoorOf = (actor, key) => {
    const door = foundry.utils.getProperty(actor, `flags.${MODULE}.${DOORS}.${key}`);
    return door && Number(door.until) > now() ? door : null;
};
/** a wall between the two – only a note, the GM decides about cover */
function wallBetween(a, b) {
    try {
        return !!CONFIG.Canvas.polygonBackends.sight.testCollision(a.center, b.center, { type: "sight", mode: "any" });
    }
    catch {
        return false;
    }
}
const startedRound = () => (game.combat?.started && (!game.combat.scene || game.combat.scene.id === canvas.scene?.id) ? Number(game.combat.round) || null : null);

async function hackAgent(target) {
    const hacker = hackerFor(target);
    if (!hacker)
        return void ui.notifications.warn("Select a token with a Breacher first.");
    const distance = bodyDistance(hacker.document, target.document), metres = Math.round((distance ?? 0) * 10) / 10;
    if (distance !== undefined && distance > RANGE) {
        const text = `${hacker.name} is ${metres} m away from ${target.name} – a Breacher reaches ${RANGE} m.`;
        if (!game.user?.isGM)
            return void ui.notifications.warn(text);
        if (!await Dialog.confirm({ title: "Out of range", content: `<p>${esc(text)}</p><p>Hack anyway?</p>`, defaultYes: false }))
            return;
    }
    const wall = wallBetween(hacker, target), door = backdoorOf(target.actor, doorKey(hacker.document)), whistle = crunchWhistle(hacker.actor);
    const content = `<p><strong>${esc(hacker.name)}</strong> hacks the Agent of <strong>${esc(target.name)}</strong> (${metres} m). It takes 1 minute (${HACK_ROUNDS} Rounds).</p>
    ${wall ? `<p><i class="fas fa-triangle-exclamation"></i> There is a wall in between – an Agent behind cover cannot be hacked, the GM decides.</p>` : ""}
    ${door ? `<p><i class="fas fa-door-open"></i> Your backdoor is still open: the hack succeeds without a Check.</p>`
        : `${whistle.length ? `<p>Crunch Whistle: + Interface ${whistle[0].value}</p>` : ""}<div class="form-group" title="e.g. login data from social engineering – the GM decides (Hope Reborn p. 178)"><label>Security info obtained beforehand (+2)</label><input type="checkbox" name="info"></div>`}`;
    const go = await Dialog.wait({ title: "Hack Agent", content, default: "go", close: () => null, buttons: {
        go: { icon: '<i class="fas fa-mobile-screen-button"></i>', label: door ? "Hack" : "Roll", callback: (html) => ({ info: !!elementOf(html)?.querySelector("[name=info]")?.checked }) },
        cancel: { icon: '<i class="fas fa-xmark"></i>', label: "Cancel", callback: () => null },
    } });
    if (!go)
        return;
    const s = { scene: hacker.document.parent.id, hacker: side(hacker.document), target: side(target.document), key: doorKey(hacker.document), wall, round: startedRound(), state: "waiting" };
    if (door)
        Object.assign(s, { state: "success", door: true, dv: door.dv });
    else {
        s.roll = await skillCheck(hacker.document, /electronics?\s*\/?\s*security|elektronik/i, "Electronics/Security Tech", "tech",
            [...whistle, ...(go.info ? [{ value: 2, source: "Security information" }] : [])]);
        if (!s.roll)
            return;
        s.info = go.info;
    }
    // an NPC hacker: only for the GMs
    const secret = !hacker.actor.hasPlayerOwner;
    const whisper = secret ? Array.from(game.users ?? []).filter(u => u.isGM).map(u => u.id) : [];
    await ChatMessage.create({ speaker: ChatMessage.getSpeaker({ actor: hacker.actor, token: hacker.document }), content: cardHTML(s), whisper, flags: { [MODULE]: { [CARD]: s } } });
    for (const json of s.roll?.dice ?? [])
        void showSavedDice([json], secret ? "gmonly" : "publicroll", s.roll.roller).catch(() => { });
}

// ---------- the card ----------
/** in a started combat: the round in which something is done */
const roundNote = (s, rounds) => (s.round ? ` – in combat: Round ${s.round + rounds}` : "");
function cardHTML(s) {
    const summary = (text) => `<p class="cprnet-combat-outcome"><i class="fas fa-mobile-screen-button cprnet-net-result-icon" aria-hidden="true"></i><strong class="cprnet-result-summary">${text}</strong></p>`;
    const note = (text) => `<small class="cprnet-net-note">${text}</small>`;
    const won = s.state === "waiting" || s.state === "none" ? undefined : s.state === "success";
    let body = s.roll ? section("attack", "Electronics/Security Tech", s.roll.html, "cprnet-attack-result " + rollOutcomeClass(won)) : "";
    if (s.state === "waiting")
        body += section("pending", "Agent", `<p class="cprnet-pending-status">Waiting for the GM: the Agent's quality</p><div class="cprnet-net-controls cprnet-defense-controls" data-hack-dv></div>`);
    else if (s.state === "none")
        body += section("result", "Result", summary(`${esc(s.target.name)} has no Agent that can be hacked`));
    else if (s.state === "fail")
        body += section("result", "Result", summary(`${esc(s.hacker.name)} <span class="cprnet-miss">fails</span> vs DV${s.dv}`));
    else {
        body += section("result", "Result", summary(s.door ? `${esc(s.hacker.name)} gets in <span class="cprnet-hit">through the backdoor</span>` : `${esc(s.hacker.name)} <span class="cprnet-hit">succeeds</span> vs DV${s.dv}`)
            + note(`Security bypassed after 1 minute${roundNote(s, HACK_ROUNDS)}.`));
        const c = s.command, kind = COMMANDS[c?.kind];
        body += c ? section("effect", "Command", summary(`${esc(kind.list[c.id])}${c.text ? `: ${esc(c.text)}` : ""}`)
            + note(`${kind.label}, ${kind.time}${roundNote(s, HACK_ROUNDS + kind.rounds)}. Lasts 24 hours at most.`)
            + (s.rebooted ? note("<strong>The Agent was rebooted: the command has ended.</strong>") : "") + `<div class="cprnet-net-controls" data-hack-reboot></div>`)
            : section("pending", "Command", `<p class="cprnet-pending-status">${esc(s.hacker.name)} implants one command</p><div class="cprnet-net-controls cprnet-defense-controls" data-hack-command></div>`);
    }
    return `<section class="rollcard cprnet-net-card"><div class="rollcard-top"><div class="cpr-block">${attackHeading("Hack Agent")}<div class="cprnet-net-floor-type">Breacher</div></div></div><div class="cprnet-resolution-card">${body}</div></section>`;
}
const tokenOf = (s, who) => game.scenes?.get(s.scene)?.tokens?.get(s[who].token);
async function chooseCommand(s) {
    const options = Object.entries(COMMANDS).map(([kind, c]) => `<optgroup label="${c.label} – ${c.time}">${Object.entries(c.list).map(([id, label]) => `<option value="${kind}.${id}">${label}</option>`).join("")}</optgroup>`).join("");
    return Dialog.wait({ title: "Implant a command", default: "go", close: () => null,
        content: `<p>One command per hack – no further Check.</p><div class="form-group"><label>Command</label><select name="command">${options}</select></div>
        <div class="form-group"><label>Details</label><input type="text" name="text" maxlength="200" placeholder="optional, e.g. which file"></div>`,
        buttons: {
            go: { icon: '<i class="fas fa-check"></i>', label: "Implant", callback: (html) => {
                    const root = elementOf(html), [kind, id] = root.querySelector("[name=command]").value.split(".");
                    return { kind, id, text: root.querySelector("[name=text]").value.trim() };
                } },
            cancel: { icon: '<i class="fas fa-xmark"></i>', label: "Cancel", callback: () => null },
        } });
}
function decorate(message, root) {
    const s = cardOf(message);
    if (!s || !root)
        return;
    root.classList.add("cprnet-combat-message", "cprnet-net-message");
    root.dataset.cprnetExchangeState = s.state === "waiting" ? "waiting" : "resolved";
    root.dataset.cprnetOutcome = s.state === "success" ? "hit" : s.state === "fail" ? "miss" : "none";
    // left column like the other cards: hacker (speaker) ↓ action ↓ target
    const sender = root.querySelector(".message-sender");
    if (sender) {
        sender.textContent = s.hacker.name;
        sender.parentElement?.querySelector(".cprnet-net-target")?.remove();
        const info = document.createElement("div");
        info.className = "cprnet-net-target";
        info.innerHTML = `<span class="cprnet-net-arrow">↓</span><span class="cprnet-net-action">Hack Agent</span><strong>${esc(s.target.name)}</strong><img src="${esc(s.target.img)}" alt="" class="is-token">`;
        sender.after(info);
    }
    const gm = !!game.user?.isGM, target = tokenOf(s, "target");
    const gmNote = (slot, text) => slot?.insertAdjacentHTML("beforebegin", `<small class="cprnet-net-note cprnet-hack-gm"><i class="fas fa-user-shield"></i> ${text}</small>`);
    const dvSlot = root.querySelector("[data-hack-dv]");
    if (dvSlot && gm) {
        const agents = agentsOf(target?.actor), external = agents.filter(a => !a.internal), likely = external[0]?.quality ?? (agents.length ? null : "standard");
        gmNote(dvSlot, (agents.length ? `On the sheet: ${agents.map(a => `${esc(a.name)} (${a.internal ? "internal – cannot be hacked" : QUALITY[a.quality].label})`).join(", ")}` : "No Agent on the sheet – without a note an Agent is Standard Quality")
            + (s.wall ? ". There is a wall in between (cover?)" : "") + (s.info ? ". <strong>+2 for security information is in the roll</strong>" : ""));
        for (const [id, q] of Object.entries(QUALITY))
            dvSlot.append(button(`${q.label.split(" ")[0]} · DV${q.dv}`, id === likely ? "fa-circle-check" : "fa-mobile-screen-button", () => send(message, { quality: id }), true, `The Agent is ${q.label}`));
        dvSlot.append(button("No hackable Agent", !likely ? "fa-circle-check" : "fa-ban", () => send(message, { quality: "none" }), true, "No Agent, an Internal Agent, a disposable phone, or behind cover", { kind: "cancel" }));
    }
    const result = root.querySelector('[data-cprnet-section="result"] .cprnet-resolution-body');
    if (gm && result && (s.state === "fail" || s.state === "success")) {
        const text = s.state === "fail" ? "The Agent detects the intrusion and warns its user after 30 seconds (10 Rounds)."
            : `To find the hack: Electronics/Security Tech vs DV${s.dv}. A reboot (5 minutes) ends it. Neither gives the hacker away.`;
        result.insertAdjacentHTML("beforeend", `<small class="cprnet-net-note cprnet-hack-gm"><i class="fas fa-user-shield"></i> ${text}</small>`);
    }
    const commandSlot = root.querySelector("[data-hack-command]");
    if (commandSlot && (gm || tokenOf(s, "hacker")?.actor?.isOwner))
        commandSlot.append(button("Choose command", "fa-terminal", async () => {
            const command = await chooseCommand(s);
            if (command)
                await send(message, { command });
        }, false, "Implant one command in the Agent"));
    const rebootSlot = root.querySelector("[data-hack-reboot]");
    if (rebootSlot && gm && !s.rebooted)
        rebootSlot.append(button("Agent rebooted", "fa-power-off", () => send(message, { reboot: true }), true, "Ends the command and removes every backdoor on this Agent", { kind: "reset" }));
}
/** GM: changes the card (and the backdoors on the target) */
async function applyPatch(message, patch, userId) {
    const s = foundry.utils.deepClone(cardOf(message)), user = game.users?.get(userId);
    if (!s || !user)
        return;
    const target = tokenOf(s, "target"), hacker = tokenOf(s, "hacker");
    if (patch.quality && user.isGM && s.state === "waiting") {
        const q = QUALITY[patch.quality];
        s.state = !q ? "none" : s.roll.total > q.dv ? "success" : "fail";
        if (q)
            s.dv = q.dv;
    }
    else if (patch.command && s.state === "success" && !s.command) {
        const c = patch.command;
        if (!user.isGM && !hacker?.actor?.testUserPermission(user, "OWNER") || !Object.hasOwn(COMMANDS, c.kind) || !Object.hasOwn(COMMANDS[c.kind].list, c.id))
            return;
        s.command = { kind: c.kind, id: c.id, text: String(c.text ?? "").slice(0, 200) };
        if (c.id === "backdoor" && target?.actor)
            await target.actor.update({ [`flags.${MODULE}.${DOORS}.${s.key}`]: { until: now() + DAY, dv: s.dv, name: s.hacker.name } });
    }
    else if (patch.reboot && user.isGM && s.command) {
        s.rebooted = true;
        if (foundry.utils.getProperty(target?.actor, `flags.${MODULE}.${DOORS}`))
            await target.actor.update({ [`flags.${MODULE}.-=${DOORS}`]: null });
    }
    else
        return;
    await message.update({ content: cardHTML(s), [`flags.${MODULE}.${CARD}`]: s });
}
async function send(message, patch) {
    if (game.user?.isGM)
        return applyPatch(message, patch, game.user.id);
    if (!primaryGM())
        throw Error("An active GM is needed.");
    game.socket.emit(CHANNEL, { agenthack: "patch", message: message.id, patch, user: game.user.id });
}

// ---------- Token HUD ----------
function decorateHUD(hud, html) {
    const token = hud.object;
    if (!token || !hackTarget(token))
        return;
    const place = (attempt = 0) => {
        if (hud.object !== token)
            return;
        // the Combat Tools may add their column a little later
        const root = elementOf(html), tries = game.modules?.get("pneuma-combattools")?.active ? 6 : 0;
        const column = root?.querySelector(".pneuma-combat-column") ?? (attempt < tries ? null : root?.querySelector(".col.right"));
        if (!column)
            return void (attempt < tries && requestAnimationFrame(() => place(attempt + 1)));
        if (root.querySelector("[data-cprnet-hack]"))
            return;
        const el = document.createElement("button");
        el.type = "button";
        el.className = "control-icon cprnet-netrun-icon";
        el.dataset.cprnetHack = "";
        el.title = `Hack Agent (Breacher of ${hackerFor(token)?.name ?? "?"})`;
        el.setAttribute("aria-label", "Hack Agent");
        el.innerHTML = '<i class="fas fa-mobile-screen-button" inert></i>';
        el.addEventListener("click", event => {
            event.preventDefault();
            event.stopPropagation();
            void hackAgent(token).catch(error => { console.error(MODULE, "Hack Agent", error); ui.notifications.error(error.message ?? String(error)); });
            void hud.close();
        });
        column.append(el);
    };
    place();
}
/** without the Combat Tools the module opens the menu itself (the hacker stays selected); with them they do it */
export const opensHackMenu = (token) => !game.modules?.get("pneuma-combattools")?.active && !isAccessPoint(token) && hackTarget(token);

export function registerAgentHack() {
    game.settings.register(MODULE, "agentHack", {
        name: "Hack Agent (Breacher)",
        hint: "Right-click another token → \"Hack Agent\", for everyone with a Breacher on the sheet (Electronics/Security Tech, 20 m). The GM sets the Agent's quality on the chat card.",
        scope: "world", config: true, type: Boolean, default: true,
    });
    Hooks.on("renderTokenHUD", decorateHUD);
    Hooks.on("renderChatMessageHTML", (message, html) => decorate(message, elementOf(html)));
    Hooks.once("ready", () => game.socket.on(CHANNEL, packet => {
        if (packet?.agenthack !== "patch" || primaryGM()?.id !== game.user?.id)
            return;
        const message = game.messages?.get(packet.message);
        if (message)
            void applyPatch(message, packet.patch, packet.user).catch(error => console.error(MODULE, "Hack Agent", error));
    }));
}
