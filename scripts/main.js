/* Easy Net Arch (Cyberpunk RED) · Foundry V13, CPR system 0.93.1 or newer
 * The NET architecture of Pneuma's Combat Tools (GM edit 0.9.30-gmedit.106) as a module of its own:
 * Access Points, Jack In / Jack Out, the NET window with floors, branches, passages, Black ICE and Demons,
 * NET actions with chat cards, Going Quiet. Works without Pneuma's Combat Tools.
 * v1.0.1: right-click on an Access Point keeps your selected Netrunner (as in the Combat Tools).
 * v2.8.0: NET Architect: a background for the scene (default, system's NET map or an own image / video). The default is an option in the
 *   Game Settings.
 * v2.7.0: Access Point settings: every Access Point has its own range (4 - 12 m or off) and can show it on the map as a Foundry
 *   template that moves along (visible to players, GM only, off; colour or hex code). The options are the defaults for new Access Points.
 * v2.6.7: "Range to the Access Point" also takes a custom value in metres.
 * v2.6.6: Hellhound and Hellbolt set the status On Fire (Mild) without Combat Tools, too; whoever burns then gets the card at the end
 *   of their Turn.
 * v2.6.5: Hellbolt: the card at the end of a burning Netrunner's Turn appears again (an error stopped it). With Combat Tools there is
 *   no card: its status On Fire deducts the damage.
 * v2.6.4: the plug icon and its dialog are always called "Access Point settings".
 *   Game Settings: the options are in categories that open and close, with shorter names and hints.
 * v2.6.3: the plug icon in a token's right-click menu (Access Point) also jacks out: a Netrunner who is still jacked in somewhere, or
 *   everyone who came in through this Access Point. The hover text and the dialog name the architecture.
 * v2.6.2: attacks on a random program (Asp, Raven, Poison Flatline) have a GM dropdown on the card, too: the random pick is
 *   preselected, another program can be chosen before "Derez". Once applied, the card says "chosen by the GM".
 * v2.6.1: "Reset Net Arch" also removes "Defeated" from every Black ICE and Demon.
 * v2.6.0: Black ICE / Demons act from the next round on: an encounter starts behind them, added later they get the top Initiative.
 *   Defeated tokens carry the skull in the NET window, too (any large status symbol, as in the scene).
 * v2.5.2: "Show to Players" and "Close for Players" are buttons in the title bar of the NET window; gone from the GM row at the bottom.
 * v2.5.1: the thick and the pulsing frame of the active token have a colour setting each; "Pathfinder reveals floors" is on by default.
 * v2.5.0: option "Pathfinder reveals floors" (Core rules p. 199-200).
 *   NET Architect: the automatic name starts with the DV ("DV6-10" when mixed), then the floors of the longest way and the
 *   branches: "DV8 6F2B 1File 2CN Wis Hel Imp".
 *   GM notes on the floors are about as large as the floor's name, only long ones get smaller; line breaks in the NET window.
 * v2.4.0: NET Architect: automatic name that tells what is inside ("8F 1File 2CN Hellhound Wisp Imp"); players no longer see
 *   the scene's name in the title of the NET window, only its navigation name or "NET Architecture"; NET Architect: info card when
 *   hovering a Black ICE / Demon in the floor menu, double-click a floor opens its sheet.
 * v2.3.1 (released with v2.4.0): readable group headings in the command list of "Hack Agent"; the NET Architect leaves out the blank template
 *   actors "Black ICE" and "Demon" and builds without an open scene, too.
 * v2.3.0: Hack Agent: right-click another token, for everyone with a Breacher (Electronics/Security Tech, Crunch Whistle, 20 m);
 *   the GM sets the Agent's quality on the card, the hacker implants one command, backdoors last 24 hours.
 * v2.2.3: NET Architect: only changes the rules allow (no branch before floor 2, one Demon per six floors, Root always ends the longest way); "Build scene" needs
 *   3–18 floors and one longest way. New defaults: 4 floors with Root (Root counts now);
 *   Branches, Black ICE, Control Nodes and Files are dropdowns: Random (default), 0-4 or Custom.
 * v2.2.2: NET Architect: a dragged floor stays where it is dropped – several separate branches can share one row; branches
 *   that would cross or touch move to another row by themselves. The NET window reads separate branches in one row correctly.
 * v2.2.1: NET Architect: the floor menu opens with a right-click; floors are moved by drag & drop (within a row, into another one,
 *   or below the rows as a new branch), branches stay on their floor;
 *   a Demon sits on a Control Node or gets a floor of its own – picking one asks whether to replace the floor.
 *   Generator: checkbox "Demon floor" (own floor also when there is a Control Node); no two Passwords and no two Black ICE
 *   of the same type in a row.
 * v2.2.0: NET Architect (GM, Scenes tab button or right-click on the folder "NET"): a generator rolls a NET architecture
 *   (floors, branches, Black ICE, Control Nodes, Files, Demon, Root), every floor and branch can then be changed by hand
 *   (click a floor: a menu with type, a specific Black ICE / Demon – image and token follow –, DV, new branch, hidden GM note); "Build scene" creates the scene with the system's
 *   floor images, floor types and DVs set and the tokens above their floors. Includes everything of v2.1.2 (not released on its own).
 * v2.1.1: the buttons of the small dialogs (Access Point …) are all equally high.
 * v2.1.2: "Close for Players" and Copy UUID use the same action names as other windows – Combat HUD dX's "Window buttons" lists them once;
 *   their icons are Foundry's (eye / crossed-out eye). Program locks (Armor, Flak, Shield) always belong to the run of the clicked
 *   token – a Netrunner still jacked in in another architecture was asked about the lock over there; answering "No" is no longer
 *   counted or reported as rezzed. Labels of the right-click menu are left-aligned again. "Close for Players" also closes the
 *   window of jacked-in players. Programs dropdown: two groups, rezzed and derezzed, instead of indented rows.
 *   Card buttons for players take the colours of the card theme (they stayed white).
 *   New world setting "active token colour". "Toggle Combat State" in the NET window keeps using the running NET encounter
 *   (no second one), and the NET window moves off the combat bar.
 *   Demons have a NET Actions counter too (maximum from their sheet): attack and search count 1.
 * v2.1.0: the NET window is a window of the new kind (ApplicationV2): title bar like every V13 window, with a ⋮ menu for the GM
 *   (Show to Players, Close for Players, Open Scene, Configure Scene) and Copy UUID. "Reveal everything" leaves hidden
 *   drawings (the GM's notes) hidden.
 * v2.0.2: Programs dropdown – a double-click counts as one click (it rezzed and derezzed at once, so Armor, Flak and Shield were used up),
 *   "used" shows right after derezzing; "Reset Net Arch" also clears the program locks of the Netrunners.
 * v2.0.1: new display name "Easy Net Arch (Cyberpunk RED)" – the module id stays cpr-net-architecture, so scenes and settings are kept.
 * v2.0.0: Foundry V13 and CPR system 0.93.1+ (Foundry V12: stay on v1.10.6). Token HUD buttons, right-click on Access Points and
 *   chat cards use the V13 API; rolls use the system's new roll classes – no libWrapper and no Combat Tools dice helpers needed
 *   any more. Access Points without an actor also work next to the Combat Tools. A message tells when the system's rolls can't
 *   be used (then a plain d10 is rolled). NET moves ignore walls in the NET scene; positions are read from the saved data (V13 animates them).
 * v1.10.6: "Netrunning" button – no journal linked by default (the old default page only existed in one world); a world that
 *   used it gets it linked once. Without a link the GM's click opens the chooser, players get a hint; "Default" became "Unlink".
 * v1.10.5: NET window – NET Actions counter: reset button (back to 0); option "NET Actions counter GM only" (default on: players' buttons greyed out).
 * v1.10.4: fix – Programs dropdown: rezzed (indented) rows stay inside the menu, REZ always shown as current/max.
 * v1.10.3: Programs dropdown – short line: only REZ ("REZ 4/7" when damaged) and "used" / "destroyed"; DEF in the hover text.
 * v1.10.2: Programs dropdown – a click on the program's icon opens the item again (the row rezzes / derezzes).
 * v1.10.1: Programs dropdown – each program shows its own icon (padlock on it when locked), rezzed ones are indented;
 *   the name is no link any more (too easy to hit).
 * v1.10.0: the Armor program lowers ALL brain damage by 4 (CP:R p. 202) – also Black ICE, Hellhound and the Unsafe
 *   Jack Out card ("Armor absorbs the brain damage" at 4 or less); texts say "body armor (SP) ignored". Option "programs
 *   once per Netrun / destroyed until the next Jack In": Armor, Flak, Shield locked for the run once rezzed and derezzed,
 *   programs destroyed by the rules (Asp, Dragon / Sabertooth / Killer at REZ 0, Poison Flatline) locked too – players
 *   can't rez them (menu, sheet), the GM is asked; Undo unlocks; a new Jack In starts without locks.
 * v1.9.1: "Unsafe Jack Out" is a checkbox "Unsafe" next to "Jack Out" (ticked: the Jack Out is unsafe, also while
 *   Superglued); NET window 960 px wide by default, so the footer is never cut off.
 * v1.9.0: Going Quiet option as a choice – names & rolls hidden / also the number of Watchers hidden (no Watcher: the GM
 *   confirms) / off. Rezzing out of combat says "no NET Action counted". Programs dropdown: "x rezzed · y installed".
 *   Pneuma's Scene Tools: players can right-click a revealed Scene Tools Access Point that is a released NET Access
 *   Point (option, Auto). Netrunner vs Netrunner: the roll dialog shows the program (Hellbolt …) instead of "Zap".
 *   "Unsafe Jack Out" button next to "Jack Out" (Jack Out greyed out while Superglued). The GM's NET window stays open on
 *   every Jack Out (also Unplug all Netrunners).
 * v1.8.1: option "NET: count only in combat" (on): NET Actions and Sword / Banhammer uses are only counted while the
 *   Netrunner (NET token or body) is in a started combat – another combat somewhere else no longer counts. Blocking when
 *   used up: only in the Netrunner's combat.
 * v1.8.0: Sword / Banhammer: counter in the button (copies left this round / installed) – each installed copy attacks once
 *   per round (CP:R p. 200), back to full every new round; used up: players can't attack, the GM may confirm. Cancelling a
 *   card in the same round gives its NET Action and its Sword / Banhammer use back.
 * v1.7.6: Programs dropdown: the whole row rezzes / derezzes, only the name opens the program.
 * v1.7.5: Programs dropdown: only the program's name is a link (hover: cyan, underlined) – opens the program.
 * v1.7.4: Programs dropdown: the switch on the left rezzes / derezzes, a click on the name opens the program.
 * v1.7.3: the "Programs" toggle in the token menu looks like the other menu buttons.
 * v1.7.2: stealthed Netrunners stand at the left / right edge of a floor; visible ones only count the visible ones for
 *   their spot – a visible Netrunner's position no longer gives a hidden one away.
 * v1.7.1: option "Going Quiet – stealth cards only for the Netrunner's owners" (on): Quiet Jack In, Evade Detection
 *   and a Watcher's search are hidden (with their dice) from every player who does not own the stealthed Netrunner.
 * v1.7.0: option "NET: Range to the Access Point" (6 m / 8 m / off): no Jack In out of range (the GM may confirm
 *   anyway); the body leaving the range during a run gives the GM an "Out of range" card with "Unsafe Jack Out".
 * v1.6.3: right-click menu moves back inside the NET window when the Programs dropdown opens (was cut off at the bottom).
 * v1.6.2: Programs dropdown stays open after a click – the entry shows its new state (and the count in the header).
 * v1.6.1: NET window: a stealthed Netrunner (also while jacking in quietly) is only shown to the GM and its owners –
 *   the other players don't see it.
 * v1.6.0: Going Quiet – option "GM rolls hidden" (on): Watcher names and the GM's counter-rolls (Black ICE PER, Watcher
 *   Interface) only for the GM, no 3D dice for players; NPC Netrunner Interface from the NET role rank; Watchers get the
 *   Pathfinder bonus; Unsafe Jack Out ignores Black ICE slipped past with Evade Detection (while still stealthed).
 *   NPC Netrunners in the architecture: GM moves / searches / runner vs runner. Player NET moves go through the GM's
 *   client. Access Point: eye icon for players, Jack In again reopens the window. Programs dropdown (rez / derez,
 *   1 NET Action; sheet changes by players count too), all programs derezzed at Jack In, NPC Netrunner hover text.
 * v1.5.13: GM: "Jack Out" / "Unsafe Jack Out" from the right-click menu keep the NET window open (the footer button still
 *   closes it).
 * v1.5.12: the right-click menu lies above the "Keys control the NET" note.
 * v1.5.11: performance – the NET window redraws once per frame instead of once per changed document (Reveal
 *   everything, Reset Net Arch …), and only rebuilds tiles / tokens when something in them changed.
 * v1.5.10: On Fire: the "Burn −2 HP" button and the Hellbolt turn-end card are gone (the status deals the 2 HP itself);
 *   "Undo On Fire" is now "Put out fire".
 * v1.5.9: GM button "Reveal everything" (between "Show to Players" and "Save Start").
 * v1.5.8: players' NET window is lower by the GM button row – the map keeps the same size as the GM's.
 * v1.5.7: Fix: a Black ICE / Demon moved onto a floor with ICE no longer lands on top of it (the target floor was not
 *   found). NET window footer, Concept D: row 1 always the same, status slot fixed, help as "?" tooltip; GM row below.
 * v1.5.6: "Toggle Combat State" opens the combat bar of Combat HUD dX when that module is active.
 * v1.5.5: "Toggle Combat State" in the NET window uses the encounter of the scene the GM is viewing (activated if
 *   needed, created if there is none) and opens a minimized Combat Tools combat bar.
 * v1.5.4: Black ICE / Demon moves run one after another (no more stacked tokens on a floor; a held arrow key moves
 *   one floor per press). Jack Out summary: programs the rules destroy (Asp, Dragon / Killer / Sabertooth below 1 REZ,
 *   Poison Flatline) are marked "destroyed – delete it and buy it again".
 * v1.5.3: GM: "Toggle Combat State" also in the right-click menu of every Netrunner token.
 * v1.5.2: GM button "Unplug all Netrunners" (next to "Reset Net Arch"): every Netrunner jacks out, other player tokens
 *   are removed – only Black ICE and Demons stay.
 * v1.5.1: Unsafe Jack Out (DeckKRASH, "Unsafe Jack Out" in the Netrunner's menu): a card with every rezzed Black ICE
 *   the Netrunner met on a card – GM buttons to roll and apply each effect, Undo there and in the Jack Out summary.
 * v1.5.0: new NET window controls (left-click: active token / move, right-click a token: actions, Tab, arrow keys
 *   only while the window has the focus; GM floor menu) and Netrunner vs Netrunner (Zap, Anti-Personnel programs,
 *   attacks on programs, Flak / Shield / Armor, Hellbolt burning, Superglue, DeckKRASH, Jack Out summary).
 * v1.4.0: the NET Actions counter counts by itself (Jack In 1 / quiet 2, every NET Action the Netrunner chooses) and
 *   stops further actions when used up during a combat – the GM may go on anyway.
 * v1.3.0: NET Actions counter in the Netrunner's NET window (▲ / ▼, limit by Interface rank, 0 at every new round).
 * v1.2.3: NET window: the map can be dragged freely again (as before 1.2.2); the stealth frame stays on top of it.
 * v1.2.2: NET window: the architecture could not be dragged out of the window; the red / turquoise stealth
 *   frame stays on top of the map.
 * v1.2.1: fix: v1.2.0 could freeze Foundry (endless loop in the chat card look).
 * v1.2.0: NET cards look like before the split again – their parts also carry the pneuma-… class names that
 *   Pneuma's Visual Tools and the Combat Tools style.
 * v1.1.1: no libWrapper conflict with the Combat Tools – their dice helpers are used when they are active,
 *   otherwise the dice handler is wrapped through libWrapper (if installed).
 * v1.1.0: works with the GM edit of the Combat Tools from gmedit.108 on (NET architecture removed there) – takes over its NET data.
 * v1.0.5: no warning any more when the GM edit of the Combat Tools is active (the module just stays off quietly).
 * v1.0.4: Banhammer attacks Black ICE / Demons (Interface + 1 + 1d10 vs DEF, 2d6 REZ).
 * v1.0.3: GitHub manifest / download links.
 * v1.0.2: runs side by side with the original Pneuma's Combat Tools (own CSS classes and data attributes,
 *   so neither touches the other's chat cards or styles). Only the GM edit of the Combat Tools, which has the
 *   NET architecture built in, switches this module off. */
import { MODULE, elementOf, toggleTokenHUD } from "./support.js";
import { registerAccessPoints, isAccessPoint } from "./access-point.js";
import { registerNetActions } from "./net-actions.js";
import { registerPrograms } from "./programs.js";
import { registerChatButtons } from "./chat-buttons.js";
import { registerLook } from "./look.js";
import { registerSceneTools } from "./scene-tools.js";
import { registerArchitect } from "./architect.js";
import { registerAgentHack, opensHackMenu } from "./agent-hack.js";
import { registerRangeArea } from "./range-area.js";
import { registerSettingsLayout } from "./settings-layout.js";

const OLD = "pneuma-combattools";
/** only the GM edit of the Combat Tools up to gmedit.107 contains the NET architecture – the original Combat Tools and gmedit.108+ do not,
 *  so with the original both run side by side (own flags, own CSS classes, own socket) */
const combatToolsWithNet = () => {
    const ct = game.modules.get(OLD), edit = /gmedit\.(\d+)/i.exec(String(ct?.version ?? ""));
    return !!ct?.active && !!edit && Number(edit[1]) <= 107;   // from gmedit.108 on the NET architecture is only in this module
};

Hooks.once("init", () => {
    if (combatToolsWithNet()) {
        // the Combat Tools have the same NET architecture built in – both together would do everything twice
        return;
    }
    registerAccessPoints();
    registerRangeArea();
    registerNetActions();
    registerPrograms();
    registerChatButtons();
    registerLook();
    registerSceneTools();
    registerArchitect();
    registerAgentHack();
    registerSettingsLayout();
    // a player's HUD on an Access Point they do not own shows only the NET buttons (the native ones would fail)
    Hooks.on("renderTokenHUD", (hud, html) => {
        const token = hud.object;
        const foreign = !game.user.isGM && !!token && !token.isOwner && (!!isAccessPoint(token) || opensHackMenu(token));   // GM keeps all buttons
        elementOf(html)?.classList?.toggle("cpr-net-foreign-ap", foreign);
    });
});

// Right-click on an Access Point works like in Pneuma's Combat Tools: the menu opens WITHOUT selecting the
// Access Point, so your Netrunner stays selected (Jack In takes the selected token). This applies to a GM while
// the Access Point is not selected, to players who do not own it, and to everyone with Shift held.
// Normal right-click behaviour stays for all other tokens.
// Done in "setup", after the token classes of other modules ("init"): the Combat Tools close the menu of every token
// without an actor, so an Access Point has to be handled before their class gets the click.
Hooks.once("setup", () => {
    if (combatToolsWithNet()) return;
    const Base = CONFIG.Token.objectClass;
    CONFIG.Token.objectClass = class NetArchToken extends Base {
        netClick = false;
        canOpenNetMenu(event) {
            return (!!isAccessPoint(this) || opensHackMenu(this)) && canvas.activeLayer === canvas.tokens && this.isVisible && !this.isPreview
                && !canvas.controls?.ruler?.active && !(CONFIG.Canvas.rulerClass?.canMeasure && event?.type === "pointerdown");
        }
        useNetMenu(event) {
            return this.canOpenNetMenu(event) && ((game.user?.isGM && !this.controlled) || !this.isOwner || !this.actor || !!event?.shiftKey);
        }
        _canHUD(user, event) {
            return super._canHUD(user, event) || this.useNetMenu(event);
        }
        _onClickRight(event) {
            this.netClick = this.useNetMenu(event);
            if (!this.netClick) return super._onClickRight(event);
            event.stopPropagation();   // no control(): the other selected tokens stay selected
        }
        _onUnclickRight(event) {
            if (!this.netClick) return super._onUnclickRight(event);
            this.netClick = false;
            event.stopPropagation();
            if (this.canOpenNetMenu(event)) toggleTokenHUD(this);
        }
        _onClickRight2(event) {
            if (!this.useNetMenu(event)) return super._onClickRight2(event);
            event.stopPropagation();   // no token sheet / config on a double right-click
        }
    };
});

// ---------- take over the NET data of Pneuma's Combat Tools (once, GM) ----------
const DOC_KEYS = { scene: ["netStart"], tile: ["netFloor", "netPassed"], token: ["accessPoint", "netrun"] };
const SETTINGS = ["netGoingQuiet", "netRulesJournal", "netAutoLyingInWait"];
Hooks.once("ready", async () => {
    if (combatToolsWithNet() || !game.user.isGM || game.users.activeGM?.id !== game.user.id) return;
    if (game.settings.get(MODULE, "migrated")) return;
    let docs = 0;
    const copy = (doc, keys) => {
        const old = doc.flags?.[OLD] ?? {}, now = doc.flags?.[MODULE] ?? {};
        const out = {};
        for (const k of keys) if (old[k] !== undefined && now[k] === undefined) out[`flags.${MODULE}.${k}`] = foundry.utils.deepClone(old[k]);
        return Object.keys(out).length ? out : null;
    };
    try {
        for (const scene of game.scenes) {
            const s = copy(scene, DOC_KEYS.scene);
            if (s) { await scene.update(s); docs++; }
            const tiles = scene.tiles.map(t => { const u = copy(t, DOC_KEYS.tile); return u ? { _id: t.id, ...u } : null; }).filter(Boolean);
            if (tiles.length) { await scene.updateEmbeddedDocuments("Tile", tiles); docs += tiles.length; }
            const tokens = scene.tokens.map(t => { const u = copy(t, DOC_KEYS.token); return u ? { _id: t.id, ...u } : null; }).filter(Boolean);
            if (tokens.length) { await scene.updateEmbeddedDocuments("Token", tokens); docs += tokens.length; }
        }
        const stored = game.settings.storage.get("world");
        for (const key of SETTINGS) {
            const old = stored?.getSetting?.(`${OLD}.${key}`);
            if (old) { try { await game.settings.set(MODULE, key, JSON.parse(old.value)); } catch (e) { await game.settings.set(MODULE, key, old.value); } }
        }
        await game.settings.set(MODULE, "migrated", true);
        if (docs) ui.notifications.info(`Easy Net Arch: NET data of Pneuma's Combat Tools taken over (${docs} scenes / tiles / tokens).`);
    } catch (error) {
        console.error(MODULE, "taking over the Combat Tools data", error);
    }
});
Hooks.once("init", () => {
    game.settings.register(MODULE, "migrated", { scope: "world", config: false, type: Boolean, default: false });
});
