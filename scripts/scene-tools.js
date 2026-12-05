// NET Architecture – Pneuma's Scene Tools Access Points (v1.9.0)
// The Access Points of Scene Tools' "NetArch Scanner" are hidden tokens: a player only sees the icon Scene Tools draws
// on top (not clickable), and Foundry ignores hidden tokens for players. When such a token is also set up and released
// as a NET Access Point, and Scene Tools has revealed it to this player, a right-click on its icon opens the NET menu
// (Jack In / Open NET view) – option "Scene Tools Access Points: players can use them" (Auto: on with Scene Tools).
import { MODULE } from "./support.js";
import { isAccessPoint } from "./access-point.js";
const ST = "pneuma-scenetools";
export function registerSceneTools() {
    game.settings.register(MODULE, "netSceneToolsAP", {
        name: "NET: Scene Tools Access Points – players can use them",
        hint: "Players can right-click a Scene Tools Access Point (a hidden token whose icon Scene Tools shows to them) to jack in – when it is also set up and released as a NET Access Point. Auto: on while Pneuma's Scene Tools is active.",
        scope: "world", config: true, type: String, default: "auto",
        choices: { auto: "Auto – on when Pneuma's Scene Tools is active", on: "On", off: "Off" },
    });
    Hooks.once("ready", () => {
        if (game.user?.isGM)
            return;
        canvas.app?.view?.addEventListener("pointerdown", onRightDown, true);
    });
}
function enabled() {
    let mode = "auto";
    try {
        mode = String(game.settings.get(MODULE, "netSceneToolsAP"));
    }
    catch { /* not registered */ }
    return mode === "on" || (mode === "auto" && !!game.modules?.get(ST)?.active);
}
/** Scene Tools has revealed this Access Point to the user (its "discovery") */
function revealedTo(doc, user) {
    const st = doc?.flags?.[ST];
    if (st?.accessPoint !== true)
        return false;
    const d = st.discovery;
    return d?.revealed === true && (d.public === true || (d.users ?? []).includes(user?.id));
}
/** a hidden Scene Tools AP under the mouse that this player may use */
function apAt(point) {
    for (const token of canvas.tokens?.placeables ?? []) {
        const doc = token.document;
        if (!doc.hidden || !isAccessPoint(token) || !revealedTo(doc, game.user))
            continue;
        const b = token.bounds ?? new PIXI.Rectangle(doc.x, doc.y, doc.width * canvas.grid.size, doc.height * canvas.grid.size);
        if (b.contains(point.x, point.y))
            return token;
    }
    return undefined;
}
function onRightDown(event) {
    if (event.button !== 2 || game.user?.isGM || !enabled() || !canvas.ready || canvas.activeLayer !== canvas.tokens)
        return;
    const point = canvas.canvasCoordinatesFromClient
        ? canvas.canvasCoordinatesFromClient({ x: event.clientX, y: event.clientY })
        : canvas.stage.toLocal(new PIXI.Point(event.clientX, event.clientY));
    const token = apAt(point);
    if (!token)
        return;
    // the NET menu on the Token HUD (only the NET buttons for a player – see main.js); the selected Netrunner stays selected
    event.preventDefault();
    event.stopPropagation();
    const hud = canvas.tokens.hud;
    if (hud.object === token)
        return void hud.clear();
    hud.bind(token);
}
