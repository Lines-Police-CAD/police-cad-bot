const { ActivityType } = require("discord.js");

// Rotating "Playing" status. The bot runs one process per shard, so the
// schedule is worked out from the clock with a fixed seed instead of
// Math.random: every shard lands on the same line at the same time, and a
// restart picks up where the schedule already is.

const GAME = "Grand Theft Auto VI";

const SCENES = [
  null, // just the game name
  "Cruising Vice City",
  "Driving through Port Gellhorn",
  "Patrolling Vice City",
  "Fishing in the Leonida Keys",
  "Airboating the Grassrivers",
  "Hiking Mount Kalaga",
  "Passing through Ambrosia",
];

const HOUR = 60 * 60 * 1000;
const MIN_SLOT = 2 * HOUR;
const MAX_SLOT = 6 * HOUR;
const ANCHOR = Date.UTC(2026, 0, 1); // schedule starts here
const SEED = 0x1a2b3c4d;

// Small deterministic PRNG (mulberry32).
function prng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Returns the scene for `now` and when the next change happens.
function currentSlot(now = Date.now()) {
  const rand = prng(SEED);
  let start = ANCHOR;
  let index = 0;
  for (;;) {
    const length = MIN_SLOT + Math.floor(rand() * (MAX_SLOT - MIN_SLOT));
    // Pick a scene that differs from the last one.
    index = (index + 1 + Math.floor(rand() * (SCENES.length - 1))) % SCENES.length;
    const end = start + length;
    if (now < end || now < ANCHOR) {
      return { scene: SCENES[index], endsAt: end };
    }
    start = end;
  }
}

function activityName(scene) {
  return scene ? `${GAME}: ${scene}` : GAME;
}

function startPresenceRotation(client) {
  let timer = null;
  const apply = () => {
    const { scene, endsAt } = currentSlot();
    try {
      client.user.setPresence({
        status: client.config.Presence.status || "online",
        activities: [{ name: activityName(scene), type: ActivityType.Playing }],
      });
    } catch (err) {
      client.error(`Failed to set presence: ${err}`);
    }
    // +1s so we land inside the next slot, never on its edge.
    timer = setTimeout(apply, Math.max(endsAt - Date.now(), 0) + 1000);
    if (timer.unref) timer.unref();
  };
  apply();
  return () => clearTimeout(timer);
}

module.exports = { GAME, SCENES, currentSlot, activityName, startPresenceRotation };
