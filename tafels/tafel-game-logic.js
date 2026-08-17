(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.TafelGame = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const LEVELS = [
    { name: 'Opwarming', icon: '🌟', tables: [2, 3] },
    { name: 'Sterk', icon: '💪', tables: [4, 6] },
    { name: 'High five', icon: '🖐️', tables: [5] },
    { name: 'Turbo tien', icon: '🚀', tables: [10] },
    { name: 'Helden', icon: '🦸', tables: [7, 8] },
    { name: 'Eindbaas', icon: '👑', tables: [9] }
  ];

  function shuffleWith(arr, random) {
    const result = arr.slice();
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  function factsForTables(tables, levelIndex, levelName, random) {
    const facts = [];
    tables.forEach(table => {
      for (let multiplier = 2; multiplier <= 10; multiplier++) {
        facts.push({ a: table, b: multiplier, levelIndex, levelName });
      }
    });
    return shuffleWith(facts, random);
  }

  function buildProgressiveQueue(selectedTables, amount, random) {
    const selected = selectedTables instanceof Set ? selectedTables : new Set(selectedTables || []);
    const rng = typeof random === 'function' ? random : Math.random;
    const requested = Math.max(0, Number(amount) || 0);
    const activeLevels = LEVELS.map((level, levelIndex) => ({
      levelIndex,
      level,
      tables: level.tables.filter(table => selected.has(table))
    })).filter(entry => entry.tables.length > 0);

    const knownTables = new Set(LEVELS.flatMap(level => level.tables));
    const bonusTables = Array.from(selected).filter(table => !knownTables.has(table));
    if (bonusTables.length > 0) {
      activeLevels.push({
        levelIndex: LEVELS.length,
        level: { name: 'Bonusronde', icon: '🎁', tables: bonusTables },
        tables: bonusTables
      });
    }

    const queue = [];
    const used = new Set();
    activeLevels.forEach(entry => {
      const pool = factsForTables(entry.tables, entry.levelIndex, entry.level.name, rng);
      const count = Math.min(3, requested - queue.length);
      for (let i = 0; i < count; i++) {
        queue.push(pool[i]);
        used.add(pool[i].a + 'x' + pool[i].b);
      }
    });

    if (queue.length < requested && activeLevels.length > 0) {
      const finalPool = shuffleWith(activeLevels.flatMap(entry =>
        factsForTables(entry.tables, LEVELS.length, 'Finalemix', rng)
      ).filter(fact => !used.has(fact.a + 'x' + fact.b)), rng);
      let index = 0;
      while (queue.length < requested) {
        if (index >= finalPool.length) {
          index = 0;
          shuffleWith(finalPool, rng).forEach((fact, i) => { finalPool[i] = fact; });
        }
        const fact = finalPool[index++];
        if (!fact) break;
        queue.push({ ...fact });
      }
    }

    return queue;
  }

  function applyCorrectAnswer(score) {
    const combo = Math.min(10, (score.combo || 0) + 1);
    return {
      points: (score.points || 0) + combo,
      combo,
      bestCombo: Math.max(score.bestCombo || 0, combo)
    };
  }

  function applyWrongAnswer(score) {
    return {
      points: score.points || 0,
      combo: 0,
      bestCombo: score.bestCombo || 0
    };
  }

  function streakTimeoutWindows(levelIndex) {
    const level = Math.max(0, Math.floor(Number(levelIndex) || 0));
    return {
      graceSec: Math.max(8, 20 - level * 2),
      countdownSec: Math.max(4, 10 - level)
    };
  }

  function streakCountdownLeft(elapsedMs, levelIndex) {
    const { graceSec, countdownSec } = streakTimeoutWindows(levelIndex);
    const elapsedSec = Math.max(0, Number(elapsedMs) || 0) / 1000;
    if (elapsedSec < graceSec) return countdownSec;
    return Math.max(0, countdownSec - Math.floor(elapsedSec - graceSec));
  }

  function shouldBreakStreakForSlowAnswer(elapsedMs, levelIndex) {
    const { graceSec, countdownSec } = streakTimeoutWindows(levelIndex);
    return (Number(elapsedMs) || 0) >= (graceSec + countdownSec) * 1000;
  }

  function spendPoints(points, amount) {
    const balance = Math.max(0, Math.floor(Number(points) || 0));
    const cost = Math.max(0, Math.floor(Number(amount) || 0));
    return Math.max(0, balance - cost);
  }

  function normalizeUnlockedMemes(values, memeCount) {
    const count = Math.max(0, Math.floor(Number(memeCount) || 0));
    const unique = [];
    (Array.isArray(values) ? values : []).forEach(value => {
      const index = Number(value);
      if (Number.isInteger(index) && index >= 0 && index < count && !unique.includes(index)) {
        unique.push(index);
      }
    });
    return unique;
  }

  function remainingLockedMemes(unlocked, memeCount) {
    const count = Math.max(0, Math.floor(Number(memeCount) || 0));
    return Math.max(0, count - normalizeUnlockedMemes(unlocked, count).length);
  }

  function pickNextMemeIndex(unlocked, memeCount, random) {
    const count = Math.max(0, Math.floor(Number(memeCount) || 0));
    if (count === 0) return -1;
    const rng = typeof random === 'function' ? random : Math.random;
    const owned = new Set(normalizeUnlockedMemes(unlocked, count));
    const pool = [];
    for (let i = 0; i < count; i++) {
      if (!owned.has(i)) pool.push(i);
    }
    const choices = pool.length ? pool : Array.from({ length: count }, (_, i) => i);
    return choices[Math.floor(rng() * choices.length)];
  }

  return {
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
  };
});