// log.js — mission state and the discovery log. The contract: chart
// GOAL_DISCOVERIES bodies, bring home at least GOAL_SAMPLES samples, and
// dock back at Haven Station. Run out of fuel adrift or lose the hull and
// the voyage ends.

export const GOAL_DISCOVERIES = 6;
export const GOAL_SAMPLES = 4;
export const SAMPLE_VALUE = 120; // science credits per sample delivered

export function makeMission() {
  return {
    state: 'playing', // 'playing' | 'won' | 'lost'
    endReason: '',
    discoveries: 0,
    samples: [],      // sample names in the cargo hold
    credits: 0,
    entries: [],      // discovery log lines, newest last
    elapsed: 0,
  };
}

export function logLine(mission, text, kind) {
  mission.entries.push({ text, kind: kind || 'info' });
  if (mission.entries.length > 40) mission.entries.shift();
}

export function onDiscover(mission, target, how) {
  mission.discoveries += 1;
  const what = target.type === 'planet' ? 'planet'
    : target.type === 'depot' ? 'fuel depot'
    : target.type === 'home' ? 'station' : 'site';
  logLine(mission, `Charted ${what}: ${target.name} (${how === 'scan' ? 'scan pulse' : 'close pass'})`, 'found');
}

export function collectSample(mission, target) {
  if (target.sampled || !target.sample) return false;
  target.sampled = true;
  mission.samples.push(target.sample);
  logLine(mission, `Sample secured: ${target.sample} (+${SAMPLE_VALUE} cr on delivery)`, 'sample');
  return true;
}

export function goalsMet(mission) {
  return mission.discoveries >= GOAL_DISCOVERIES && mission.samples.length >= GOAL_SAMPLES;
}

export function finishVoyage(mission, won, reason) {
  mission.state = won ? 'won' : 'lost';
  mission.endReason = reason;
  if (won) mission.credits = mission.samples.length * SAMPLE_VALUE;
}
