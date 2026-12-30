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

## 4. Upload + playtest

Default test sub in `devvit.json`: **r/PlayWitchHuntOnline**. App id: **witch-hunt-online**.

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

## 5. Submit for review (when ready)

```cmd
cd packages\devvit-app
npm run launch
```

## First-time Reddit app only

```cmd
cd packages\devvit-app
npm run register-app
```

## More detail

- [docs/deployment.md](../../docs/deployment.md#reddit-devvit-path) — full moderator checklist
- [README.md](./README.md) — package layout