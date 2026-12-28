# Lofi Flurry Rush

[**Play in your browser**](https://flurryrush.online/) · [**Gameplay demo (4:32)**](https://github.com/roamfilm/lofi-flurry-rush-clay-iii/releases/tag/v70) · [Demo chapters](docs/demo.md) · [Verify Sui Shuffle](#verify-sui-shuffle) · [CLAY Hackathon III](https://hackathon.lofitheyeti.com/)

![Lofi and four rivals under the Flurry Rush logo](docs/title.jpg)

**Five riders. Two laps. One snowball saved for the last corner.**

Lofi Flurry Rush is a browser snowboard racer by RoamFilm. Chase friends through four snowy worlds, practice against CPU riders, or race for a place on the 15-day points board. A second jump sends your rider into a flip. A well-timed item can change the order at the finish.

## Take a run

1. Open [FlurryRush.online](https://flurryrush.online/), choose **Play Now**, and sign in with ChatGPT to save your rider. Racing requires no wallet.
2. Choose **Play → You vs CPU** to practice. For multiplayer, open **Rank Race**, create a lobby and invite a friend. Use **Custom Race** for a private room.
3. Steer around obstacles, jump over barriers and collect Drops. Purple bubbles give you items. After the finish, open your profile to see **History**, **Statistics** and **Replay**.

| Steering | Jump and flip | Rush | Use item |
| --- | --- | --- | --- |
| ← or → | Space, then Space in midair | Q | E |
| Swipe sideways | Swipe up or tap Jump | Tap Rush | Tap the item |

![Five riders prepare for a Sui Shuffle race](docs/riders.jpg)

## Why Sui

If your friend finds a faster line through Sui Shuffle, you can try it in another room that day. The main route is shared. Your decisions on it are yours.

- [The Worker](worker.js) requests a public Sui Mainnet checkpoint over GraphQL and caches it for the UTC day. It uses a bundled checkpoint if the service is unavailable.
- [The lobby](game/club.js) combines the checkpoint digest, UTC date and room ID. [The simulation](game/core.js) uses the first two fields for the Sui Shuffle course. Some pickups can still vary by room.
- Accounts, results and game currencies stay off-chain. There is no deployed Move package.

## Verify Sui Shuffle

Use **Node.js 24**. The following commands run locally without an account or package installation.

```sh
node verify-course.cjs
node build.cjs
node check.mjs
node verify-chat.mjs
```

The course check compares the actual obstacle positions between two rooms and checks that a different day or checkpoint can change the course. The remaining checks build the hosted client and Worker, then exercise multiplayer state, persistence, chat permissions and media access with test data.

### Offline preview

Run `node game/build.cjs` and open **game/Lofi Flurry Rush.html** directly from disk. The file version uses a local rider. To race other people, use the [hosted game](https://flurryrush.online/). Serving the file over HTTP selects the hosted client, which expects a backend.

| On the course | From the side |
| --- | --- |
| ![Players approach a line of purple mystery bubbles](docs/race.jpg) | ![Riders clear the barrier in midair](docs/jump.jpg) |

## Source and deployment

This is a public review build based on release **v70**. The hosted game uses trusted platform sign-in, a Worker, D1 and R2. The [schema](drizzle/) and [client](game/src/) are included. A deployment must supply its own authentication boundary and storage. Only trust identity headers from a verified authentication gateway.

Real purchases are disabled in this build. Payment destinations, payment QR codes, checkout video, Android installer, deployment identifiers, live player data and private keys are excluded. See [third-party notices](game/THIRD_PARTY.txt).

An independent CLAY III project by **RoamFilm**.
