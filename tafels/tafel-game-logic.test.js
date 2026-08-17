const assert = require('node:assert/strict');
const {
  LEVELS,
  buildProgressiveQueue,
  applyCorrectAnswer,
  applyWrongAnswer,
  streakTimeoutWindows,
  streakCountdownLeft,
  shouldBreakStreakForSlowAnswer,
  spendPoints,
  normalizeUnlockedMemes,
  remainingLockedMemes,
  pickNextMemeIndex
} = require('./tafel-game-logic.js');

assert.deepEqual(
  LEVELS.map(level => level.tables),
  [[2, 3], [4, 6], [5], [10], [7, 8], [9]],
  'levels must follow the requested learning order'
);

const queue = buildProgressiveQueue(new Set([2, 3, 4, 5, 6, 7, 8, 9, 10]), 18, () => 0.42);
assert.equal(queue.length, 18);
assert.ok(queue.slice(0, 3).every(fact => [2, 3].includes(fact.a)));
assert.ok(queue.slice(3, 6).every(fact => [4, 6].includes(fact.a)));
assert.ok(queue.slice(6, 9).every(fact => fact.a === 5));
assert.ok(queue.slice(9, 12).every(fact => fact.a === 10));
assert.ok(queue.slice(12, 15).every(fact => [7, 8].includes(fact.a)));
assert.ok(queue.slice(15, 18).every(fact => fact.a === 9));

const filtered = buildProgressiveQueue(new Set([3, 8]), 6, () => 0.25);
assert.ok(filtered.every(fact => [3, 8].includes(fact.a)));
assert.ok(filtered.slice(0, 3).every(fact => fact.a === 3));
assert.ok(filtered.slice(3).every(fact => fact.a === 8));

assert.deepEqual(buildProgressiveQueue(new Set(), 20), []);
assert.deepEqual(buildProgressiveQueue(new Set([2]), 0), []);
const longGame = buildProgressiveQueue(new Set([2]), 25, () => 0.5);
assert.equal(longGame.length, 25);
assert.ok(longGame.every(fact => fact.a === 2));

let score = { points: 0, combo: 0, bestCombo: 0 };
for (let i = 0; i < 12; i++) score = applyCorrectAnswer(score);
assert.deepEqual(score, { points: 75, combo: 10, bestCombo: 10 });
score = applyWrongAnswer(score);
assert.deepEqual(score, { points: 75, combo: 0, bestCombo: 10 });
score = applyCorrectAnswer(score);
assert.deepEqual(score, { points: 76, combo: 1, bestCombo: 10 });

assert.equal(spendPoints(12, 1), 11);
assert.equal(spendPoints(2, 5), 0);
assert.equal(spendPoints(-3, 1), 0);
assert.equal(spendPoints(8, -1), 8);
assert.deepEqual(normalizeUnlockedMemes([3, 1, 3, -1, 99, '2'], 5), [3, 1, 2]);
assert.deepEqual(normalizeUnlockedMemes(null, 5), []);
assert.equal(pickNextMemeIndex([0, 1, 3], 5, () => 0), 2);
assert.equal(pickNextMemeIndex([0, 1, 2, 3, 4], 5, () => 0.99), 4);
assert.equal(pickNextMemeIndex([], 0), -1);
assert.equal(remainingLockedMemes([0, 1, 3], 5), 2);
assert.equal(remainingLockedMemes([0, 1, 2, 3, 4], 5), 0);
assert.equal(remainingLockedMemes([], 55), 55);
assert.deepEqual(streakTimeoutWindows(0), { graceSec: 20, countdownSec: 10 });
assert.deepEqual(streakTimeoutWindows(1), { graceSec: 18, countdownSec: 9 });
assert.ok(streakTimeoutWindows(5).graceSec < streakTimeoutWindows(0).graceSec);
assert.ok(streakTimeoutWindows(5).countdownSec < streakTimeoutWindows(0).countdownSec);
assert.equal(streakCountdownLeft(19999, 0), 10);
assert.equal(streakCountdownLeft(20000, 0), 10);
assert.equal(streakCountdownLeft(29000, 0), 1);
assert.equal(shouldBreakStreakForSlowAnswer(29999, 0), false);
assert.equal(shouldBreakStreakForSlowAnswer(30000, 0), true);

const fs = require('node:fs');
const html = fs.readFileSync('image-tafeltrainer.html', 'utf8');
assert.match(html, /<script src="tafel-game-logic\.js"><\/script>/);
assert.match(html, /id="scoreCt"/);
assert.match(html, /id="comboCt"/);
assert.match(html, /id="levelBanner"/);
assert.match(html, /TafelGame\.buildProgressiveQueue\(gekozenTafels, maxVragen\)/);
assert.match(html, /id="memeOverlay"/);
assert.match(html, /totGoed % 5 === 0/);
assert.match(html, /https:\/\/media\.giphy\.com\/media\//);
assert.match(html, /id="memeCaption"/);
assert.match(html, /IK NA 5 GOEDE ANTWOORDEN/);
assert.match(html, /id="memeGalleryOverlay"/);
assert.match(html, /id="memeGalleryGrid"/);
assert.match(html, /id="memeViewerOverlay"/);
assert.match(html, /id="memeViewerBalance"/);
assert.match(html, /onclick="openMemeGallery\(\)"/);
assert.match(html, /unlockedMemes/);
assert.match(html, /memeViewInterval = setInterval/);
assert.match(html, /TafelGame\.spendPoints\(starBalance, 1\)/);
assert.match(html, /TafelGame\.pickNextMemeIndex\(unlockedMemes, FUNNY_MEMES\.length\)/);
assert.match(html, /memeGalleryRemaining/);
assert.match(html, /TafelGame\.remainingLockedMemes\(unlockedMemes, FUNNY_MEMES\.length\)/);
assert.match(html, /id="streakCountdown"/);
assert.match(html, /startStreakWatch\(\)/);
assert.match(html, /TafelGame\.shouldBreakStreakForSlowAnswer/);
assert.match(html, /STITCH DANCE NA WEER 5 GOED/);
assert.match(html, /ROBLOX DANCE NA ELKE COMBO/);
assert.match(html, /MARK ROBER VICTORY DANCE/);
assert.match(html, /SCIENCE BOB-ENERGIE/);
const memeUrls = [...html.matchAll(/url: 'https:\/\/media\.giphy\.com\/media\/[^']+\/giphy\.gif'/g)];
assert.ok(memeUrls.length >= 55, 'expected at least 55 memes, got ' + memeUrls.length);
assert.equal(new Set(memeUrls.map(m => m[0])).size, memeUrls.length, 'meme urls must be unique');

console.log('tafel game logic tests passed');