# Fresh Windows setup — minigame only (no chat)

Delete any old clone so you do not upload the wrong client or an old build.

## 0. Remove old folder (recommended)

```cmd
cd %USERPROFILE%\Documents
rmdir /s /q witch_hunt_minigame
```

## 1. Clone

```cmd
mkdir witch_hunt_minigame
cd witch_hunt_minigame
git clone https://github.com/nsfwdroidweb-cyber/witch_hunt_minigame_.git .
git checkout main
git pull origin main
```

## 2. Install + build

Node **22+** required (`node -v`).

```cmd
npm install
npm run build:devvit
```

Expect **`[graveyard] splash.html and game.html are Graveyard Run`** and **`[WH-DEBUG-BUILD] All checks passed`**.

## 3. Confirm minigame (not 8-player circle)

```cmd
findstr /C:"btn-play" /C:"graveyard/play.js" packages\devvit-app\dist\client\splash.html
```

Must **not** contain `Enter the circle` or `default.js`.

## 4. Reddit login

```cmd
cd packages\devvit-app
npm run login
npx devvit whoami
```

## 5. Upload + playtest

App id: **`witch-hunt-online`**. Test sub: **`r/PlayWitchHuntOnline`**.

```cmd
npm run deploy
```

Must print **`[minigame-upload] OK`**, then:

```cmd
npm run dev -- r/PlayWitchHuntOnline
```

Playtest URL:

`https://www.reddit.com/r/PlayWitchHuntOnline/?playtest=witch-hunt-online`

On the sub: install/update this app → **new post** via **Create Witch Hunt Minigame post**.

You should see **Play** and the graveyard duel only — **no chat, no seats, no lobby**.

## 6. Submit for review

Use listing copy in `assets/reddit/LISTING.txt` (minigame only, no chat).

Player-facing text for the developer portal: **`REDDIT_PUBLISH_README.md`**.

```cmd
npm run launch
```

## If Reddit mentioned “chat”

This repo uploads the **minigame only**: static client + server that only creates posts. Chat APIs are **not** shipped in the server bundle. If an old version is still installed, remove the app from the test sub and upload again with a **new post**.

## First-time app on Reddit

```cmd
npm run register-app
```