# Easy Net Arch (Cyberpunk RED) v2.8.0

Run Cyberpunk RED NET Architectures in **Foundry VTT V13** – Access Points, Jack In / Jack Out, a live NET window and all NET actions with chat cards.
Made with Claude.ai. Formerly called "NET Architecture (Cyberpunk RED)" – same module, same ID (`cpr-net-architecture`).

**▶ [Watch the 1-minute clip on YouTube](https://youtu.be/SIa0LFc3HfA)** – build a NET Architecture, jack in, crack a Password, fight a Hellhound, jack out.

<a href="https://youtu.be/SIa0LFc3HfA"><img alt="Easy Net Arch – 1-minute clip on YouTube" src="docs/clip.jpg" width="800"></a>

## 🖥️ The whole Netrun in one picture-in-picture window – side by side with combat
**This is the heart of the module.** When a Netrunner jacks in, the NET Architecture opens in its **own floating window on top of the battlemap**. Nobody has to switch scenes:
- **Everyone stays on the battlemap.** The Netrunner runs the NET in the window while the rest of the crew keeps fighting, sneaking or talking right beside it.
- **Netrun and combat run at the same time.** Netrunner, Black ICE and Demons join the **same encounter** as the meat-space fight – one initiative order, one round, NET Actions and the meat-space turns in turn.
- **Everything happens in the window:** moving through the floors, all NET Actions, programs, Black ICE and Demon attacks – with chat cards and the system's own dice.
- Players get their window on Jack In, the GM sees every run and can show or close the window for the players.

## How to build a NET Architecture
**Before you start:** this module brings the **tools**, not the NET content. **Create your Black ICE and Demon actors in the Actors tab first** (e.g. Hellhound, Wisp, Efreet) – they are not part of this module.

1. Open the **Scenes** tab and click **NET Architect** (or right-click the folder `Net` → **New NET Architecture**).

   <img alt="NET Architect button in the Scenes tab" src="docs/net-architect-button.png" width="360">

2. Set the numbers – Floors, Branches, Black ICE, Control Nodes, Files, Demon, Root – and click **Generate**. **Floors** is the length of the main row, Root included; branches come on top. Branches, Black ICE, Control Nodes and Files are **Random** by default – or pick 0 to 4, or **Custom…** for any number. Roll again until you like it. Tick **Demon floor** to give the Demon a floor of its own instead of a Control Node.
3. **Right-click a floor** to change it: Password, File, Control Node, Root, a specific **Black ICE** or **Demon** from your Actors tab (image and token come with it), DV, **Create new branch**, swap, remove, or a hidden GM note. You can also drag an actor from the Actors tab onto a floor.
   - **Drag a floor** anywhere – onto another floor to insert it there, or to a free place: it stays in that row and column and continues the floor on its left, or **starts a new branch** behind the floor above. Several separate branches can share one row. A branch moves along with the floor it starts behind.
   - **A Demon** sits on a Control Node or has a floor of its own: when you pick one, the module asks whether to replace the floor with a Demon floor or to put the Demon on a Control Node.

   <img alt="NET Architect window with the floor menu" src="docs/net-architect-window.png" width="800">

4. The architect follows the building rules (Core p. 210 and 218): changes they don't allow are refused, and if something is still missing, the line at the bottom turns red and tells you what. Give it a name and choose the difficulty.
   - **Background:** the default one, or **Custom…** for your own image or video. Set your default in the Game Settings (**NET Architect** → **Default background**); left empty, it is the system's NET map. The scene takes the shape of your picture, so nothing gets distorted.
5. Click **Build scene**. The scene lands in the folder `Net` (created if missing) with floors, branches, DVs and the Black ICE / Demon tokens above their floors, hidden from players.
6. On your battlemap, right-click any token → make it an **Access Point** for that scene. Your Netrunners jack in there.

**By hand:** you can still build the scene yourself (e.g. with the system's NET Architecture item). Only scenes in a folder named `Net` (or its subfolders) are recognised. Place the Black ICE and Demon tokens above their floors and **never place a Demon on Floor 1**.

<img width="590" height="834" alt="image" src="https://github.com/user-attachments/assets/5a17183b-4070-479c-aa8e-f2aa9b631cb9" />
<img width="927" height="382" alt="image" src="https://github.com/user-attachments/assets/7777f9eb-6a8d-41f4-9463-42dfe08c267d" />
<img width="907" height="360" alt="image" src="https://github.com/user-attachments/assets/e341c9ab-f0f9-4054-8053-dd7644af3b23" />
<img width="504" height="399" alt="image" src="https://github.com/user-attachments/assets/517c533c-01c5-43dc-b5fd-423cd2f639b3" />
<img width="289" height="686" alt="image" src="https://github.com/user-attachments/assets/4c70e548-911d-484c-a67c-51a0286af279" />


## Features
- **NET Architect** (GM): button in the Scenes tab, or right-click the folder `Net` → **New NET Architecture**
  - **Generate** rolls an architecture: floors, branches, Black ICE, Control Nodes, Files, a Demon (Imp, Efreet, Balron) and Root – roll again until you like it; Passwords and Black ICE of the same type don't follow each other as long as there are enough other floors; the first two floors get File, Password, Skunk, Wisp or Killer if the numbers allow it
  - Then change **every floor and every branch by hand**: right-click a floor and pick from its menu – Password, File, Control Node, Root, a **specific Black ICE or Demon** from your Actors tab (image and token come with it), DV (6 / 8 / 10 / 12 or any value), **Create new branch**, swap, remove, a hidden GM note; actors can also be dragged onto a floor
  - **Move floors by drag & drop** to any place – a free one starts a new branch there, several branches can share one row, branches stay on their floor
  - **Demons** sit on a Control Node or get a floor of their own – you are asked when you pick one, the generator has the checkbox **Demon floor**
  - **Only what the rules allow:** no branch before the second floor of the main row, one Demon per floor and per six floors. **Root always sits at the end of the longest way** and moves there by itself. **Build scene** needs 3 to 18 floors and one way that is the longest. What you put on a floor is up to you – the same type twice in a row is fine by hand
  - **Info card:** hover a Black ICE or Demon in the floor menu's list to see its values and effect from the actor's sheet; **double-click** a floor to open the sheet of its Black ICE or Demon
  - **Automatic name** (checkbox **Auto Name**, on by default) tells what is inside, e.g. `DV8 6F2B 1File 2CN Wis Hel Imp`: DV 8 (`DV6-10` when mixed), 6 floors on the longest way, 2 branches, 1 File, 2 Control Nodes, the Black ICE and the Demon – shortened to fit one line; type a name of your own to switch it off
  - Players don't see the scene's name in the NET window, only its **navigation name** (scene configuration) or "NET Architecture"
  - **Build scene** creates the scene in the folder `Net` with the system's floor images (animated or still), floor types and DVs set and the tokens above their floors (hidden from players)
  - The Black ICE / Demon actors still come from your Actors tab
- Turns any token into an **Access Point** – configure it, lock/release it for players
- **Jack In / Jack Out** from the token's right-click menu – your Netrunner stays selected
- **NET window** showing the architecture: floors, branches, passages, Black ICE and Demons
- **Title bar** of the NET window (GM): an eye for **Show to Players**, a crossed-out eye for **Close for Players** (the runs go on – Jack In on the Access Point reopens the window), in the ⋮ menu **Open Scene**, **Configure Scene** – plus Copy UUID of the NET scene
- **Pathfinder reveals floors** (option, on by default): the roll opens the map by itself – by the Core rules (as many floors as the roll, up to the first uncracked Password with a higher DV; players don't see the DVs until a Netrunner enters the floor)
- **Reveal everything** (GM) shows all floors, arrows, Black ICE and Demons – hidden drawings (your notes in the scene) stay hidden
- Runners only see the floors they have already reached
- All **NET actions** with chat cards and the system's own dice (Dice So Nice works)
- **New controls:** left-click a token to make it active (Tab cycles), left-click a floor or use the arrow keys to move, right-click a token for the active token's actions against it – the GM can steer every Netrunner, Black ICE and Demon
- Attack Black ICE & Demons with **Zap, Sword or Banhammer** – Sword and Banhammer show how many copies are left this round (each installed copy attacks once per round)
- **Count only in combat** (option, on by default): NET Actions and Sword / Banhammer uses are only counted while the Netrunner is in a started combat
- **Cancel** a card in the same round and its NET Action (and Sword / Banhammer use) is given back
- **Netrunner vs Netrunner:** Zap, Vrizzbolt, Hellbolt, Nervescrub, Poison Flatline, Superglue, DeckKRASH and attacks on the target's rezzed programs – Flak, Shield and Armor count automatically, every effect is applied by the GM on the chat card and can be undone in the Jack Out summary
- **Jack Out** in the NET window with an **Unsafe** checkbox – an **Unsafe Jack Out** (checkbox, menu or DeckKRASH, also while Superglued): a card lists every rezzed Black ICE the Netrunner met – the GM rolls and applies each effect, with Undo there and in the Jack Out summary
- **Forgotten Netrun?** (GM) Right-click the Netrunner's token on the battlemap → plug icon **Access Point settings**: the dialog names every architecture it is still jacked in to and offers **Jack Out**; on an Access Point it does the same for everyone who came in there
- **Unplug all Netrunners** (GM): every Netrunner jacks out with its Jack Out summary, other player tokens are removed – only Black ICE and Demons stay
- **Black ICE & Demons** fight back – the GM applies damage, effects and status with one click on the chat card (with Undo); when an attack hits a random program, the GM can pick another one from a dropdown first
- **NET Actions counter** in the Netrunner's window – counts Jack In (quiet: 2) and every NET Action the Netrunner uses, blocks further ones when used up during combat (GM can override), ▲ / ▼ to correct, ↺ to reset to 0, back to 0 every new round
  - **Demons** have the counter too (maximum: NET Actions on their sheet) – their attack and their search count 1 each, what they do with Control Nodes is added by hand
- **Only the GM changes the counter** (option, on by default): only the GM changes the counter by hand – players see ▲ / ▼ / ↺ greyed out; automatic counting is not affected
- **Going Quiet** and optional automatic **Lying in Wait**
- **Going Quiet, hidden GM rolls** (option): names & rolls hidden (default), also the number of Watchers hidden, or all open – players see their own roll and whether they stay undetected
- **Going Quiet, private stealth cards** (option, on by default): Quiet Jack In, Evade Detection and Watcher searches – card and dice – only for the GM and the stealthed Netrunner's owners
- **Stealthed Netrunners** are invisible to other players in the NET window and keep to the edge of a floor – a visible Netrunner's position never gives them away
- **NPC Netrunners** in the architecture: the GM moves them like Netrunners, searches with them (Interface from their NET role + Pathfinder) and fights runner vs runner in both directions – they stay Watchers
- **Armor** (Defender) lowers all brain damage by 4 – also from Black ICE and the Unsafe Jack Out card
- **Lock used and destroyed programs** (option): Armor, Flak and Shield can only be used once per run, programs destroyed by the rules (Asp, Dragon, Sabertooth, Killer, Poison Flatline) stay locked until the next Jack In or "Reset Net Arch" – players can't rez them, the GM is asked
- **Programs** in the Netrunner's right-click menu: click the row to rez / derez (1 NET Action – counted in combat – also when a player does it on the sheet), click the program's icon to open it – every program starts derezzed at Jack In; hover an NPC Netrunner to see its rezzed programs
  - each program shows its own icon (a small padlock when locked); rezzed and derezzed programs are listed in two groups, a click moves the program into the other one
  - short info line: REZ as current/max (e.g. `REZ 4/7` when damaged) and `used` / `destroyed` for locked programs – DEF and details in the hover text
- **Range on the map**: show an Access Point's range as a coloured Foundry template (ready-made colours or your own hex code) around it – visible to players, GM only or not at all (plug icon → Access Point settings). It moves with the Access Point and can be changed or deleted with Foundry's own tools
- **Range to the Access Point** (set per Access Point: 6 m and 8 m are RAW, 4 m, 10 m and 12 m marked as Homebrew, or off; the options are the defaults for new ones): no Jack In out of range; if the body leaves the range during a run, the GM gets an "Out of range" card with Unsafe Jack Out
- **Open NET view** on the Access Point (eye icon) – Jack In again simply reopens the running window
- **Black ICE in the Initiative Queue** (option, on by default): Black ICE and Demons go to the top, but act from the next round on – the Netrunner finishes the current Turn first, whether the encounter is just starting or already running
- **Defeated** tokens (Combat Tracker or Combat HUD) carry the skull in the NET window, too; "Reset Net Arch" removes it from Black ICE and Demons
- **Active token colours** (options **Thick frame** and **Pulsing frame**, set by the GM for everyone): one colour for the thick frame around the active token in the NET window and one for the thin, pulsing frame
- Player moves in the NET go through the GM's client – Combat Tools' movement mode never blocks them
- **Hack Agent** (option, on by default): everyone with a **Breacher** on the sheet can hack another character's Agent – select your token, right-click the target → phone icon (rules: Tales of the RED: Hope Reborn p. 178–179)
  - Electronics/Security Tech with the system's own roll dialog, range 20 m, + Interface with a **Crunch Whistle** in the equipped Cyberdeck, +2 for security information
  - The GM sees the Agents on the target's sheet and picks the quality (DV 17 / 21 / 24) or "No hackable Agent" on the chat card – the menu never tells whether somebody carries one
  - On a success the hacker implants **one command** (Basic, Core or Secure Function, with the time it takes); a **backdoor** lets this hacker in without a Check for 24 hours of game time, **Agent rebooted** (GM) ends it
- Link a journal with your NET rules for quick reference
- Live sync – GM and players see the same state

## Installation
**Recommended:** in Foundry's setup screen go to **Add-on Modules → Install Module** and paste this manifest URL:
```
https://github.com/Dantocks/cpr-net-architecture/releases/latest/download/module.json
```
**Foundry V12:** stay on v1.10.6 (no further updates) – use this manifest URL instead:
```
https://github.com/Dantocks/cpr-net-architecture/releases/download/v1.10.6/module.json
```
**Manual (V13):** download `cpr-net-architecture_v2.8.0.zip` from the latest release and unzip it into `Data/modules/cpr-net-architecture/`.

Then:
1. Restart Foundry if needed
2. Open your world, **Manage Modules** → enable **Easy Net Arch (Cyberpunk RED)**
3. Set up your NET scenes as described above
4. Right-click a token on your map → configure it as an Access Point and link it to a NET scene

Requires **Foundry V13** and the **Cyberpunk RED Core system v0.93.1** or newer. No other module is required – it works alongside Pneuma's Combat Tools and Visual Tools (V13 versions), but does not need them.

**Pneuma's Scene Tools:** its NetArch Scanner Access Points are hidden tokens. Set such a token up as a NET Access Point (GM: right-click → plug icon) and release it – players it was revealed to can then right-click its icon to jack in (option "Scene Tools Access Points", Auto by default). The GM's window stays open on every Jack Out.

## Unofficial content
NET Architecture is unofficial content provided under the Homebrew Content Policy of R. Talsorian Games and is not approved or endorsed by RTG. This content references materials that are the property of R. Talsorian Games and its licensees.
