# Fresh Windows setup — clone, build, upload Devvit

Use a **new folder** on your laptop. Node **22+** required (`node -v`).

## 1. Clone

```cmd
cd %USERPROFILE%\Documents
mkdir witch_hunt_minigame
cd witch_hunt_minigame
git clone https://github.com/nsfwdroidweb-cyber/witch_hunt_minigame_.git .
git checkout main
git pull origin main
```

## 2. Install + build (offline check)

```cmd
cd %USERPROFILE%\Documents\witch_hunt_minigame
npm install
npm run build:devvit
```

Look for **`[WH-DEBUG-BUILD] All checks passed`** and **`graveyard splash has mute control`**.

## 3. Reddit CLI login (once per machine)

```cmd
cd packages\devvit-app
npm run login
npx devvit whoami
```

## 4. Confirm minigame (not 8-player circle)

After build, these must exist and **must not** mention “Enter the circle”:

```cmd
findstr /C:"btn-play" /C:"graveyard/play.js" packages\devvit-app\dist\client\splash.html
```

You should see **Play** + **graveyard/play.js**. If you see `Enter the circle` or `default.js`, run `npm run build` again from `packages\devvit-app`.

`npm run deploy` runs **`[minigame-upload] OK`** before upload; it refuses the React full-game client.

## 5. Upload + playtest

Default test sub in `devvit.json`: **r/PlayWitchHuntOnline**. App id: **witch-hunt-online** (use this slug in the playtest URL, not `witch-hunt`).

```cmd
cd packages\devvit-app
npm run deploy
npm run dev -- r/PlayWitchHuntOnline
```

Or run the helper (same folder):

```cmd
scripts\devvit-playtest-windows.cmd
```

Open in browser:

`https://www.reddit.com/r/PlayWitchHuntOnline/?playtest=witch-hunt-online`

On the sub: install/update the app → mod menu **Create Witch Hunt Minigame post** → play; use **Sound on / Sound off** during the duel.

## 6. Submit for review (when ready)

```cmd
cd packages\devvit-app
npm run launch
```

## Wrong app on Reddit?

If playtest shows **Enter the circle** / 8 seats, you are on the **old app** or an old upload:

- Playtest URL must use **`?playtest=witch-hunt-online`** (see `name` in `devvit.json`).
- On the mod sub: remove the old **Witch Hunt** app if installed, then install the version from this upload.
- Create a **new** post after upload (old posts keep the client they were created with).

## First-time Reddit app only

```cmd
cd packages\devvit-app
npm run register-app
```

## More detail

- [docs/deployment.md](../../docs/deployment.md#reddit-devvit-path) — full moderator checklist
- [README.md](./README.md) — package layout