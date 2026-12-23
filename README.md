# Кто платит?

A small online card game for playing with friends in the browser, based on the rules of La Cuenta. The interface is in Russian. It has no npm dependencies and needs only Node.js.

## Requirements

- Node.js 18 or newer: https://nodejs.org (LTS). On Windows you can also run `winget install OpenJS.NodeJS.LTS`.
- Optional: `cloudflared`, which gives you an internet link for friends who are not on your home network.
  - Windows: `winget install --id Cloudflare.cloudflared`
  - macOS: `brew install cloudflared`
  - Linux: see https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/
  - You can also put `cloudflared` or `cloudflared.exe` next to `server.js`.

## Run

- Windows: double-click `start-windows.bat`.
- macOS or Linux: run `./start-mac-linux.sh`.
- Any OS: run `node server.js`.

The console prints three addresses:
- a local address;
- a home-network address;
- if cloudflared is installed, a public `https://…trycloudflare.com` link.

The public link changes on every start. Keep the window open while you play, and press Ctrl+C to stop.

### Docker

Build and run the container with persistent room storage:

```
docker build -t kto-platit .
docker run --name kto-platit -p 3000:3000 -v kto-platit-data:/app/data kto-platit
```

Open `http://localhost:3000`. The container runs without the optional cloudflared tunnel; publish the port through your own host or proxy if friends are connecting remotely.

Options:

```
node server.js --port 3000     # choose a port (default 3000, or the PORT env variable)
node server.js --no-tunnel     # do not start cloudflared
```

Tables are saved to `data/rooms.json` and restored after a restart. A table is removed after 48 hours without activity.

## Play

1. Open the link and press "Создать стол".
2. The host can start alone. Friends request to join from the invite link or 4-letter table code; the host approves each request.
3. Players approved after the game starts join with the current average balance.

Each turn lasts 50 seconds; if time runs out, play advances automatically (or asks for the bill if the player cannot play). Players can leave at any time and take their current balance with them. The game never shows the running bill or the number of cards on the table: players count for themselves. Asking for the bill too early is announced to everyone, and that player cannot ask again until their next turn. There is a table chat next to the game.

The full rules are under the "Правила" button in the game.

## Configuration

Card counts, dish names and prices, wine prices, starting savings, and the 50-second turn timer are in `config.js`. `billWindowSec` sets a time limit for playing cards after the bill is asked; `0` means the game waits until every player who can play such a card has finished.

## Tests

```
npm test
```
