import test from 'node:test';
import assert from 'node:assert/strict';
import { JOBS, JOB_CATEGORIES } from '../data/jobs.ts';
import { CITY_LANDMARKS, getRailwayPointAt } from './cityLayout.ts';
import { evaluateAchievements } from './achievements.ts';
import {
  applyCitizenBrainChat,
  applyCitizenBrainThought,
  assignJobToCitizen,
  celebrateCityFestival,
  createInitialCityState,
  distributeCityBonus,
  filterCitizens,
  getCityStats,
  killCitizen,
  markCitizenCremated,
  openBankAccount,
  pairCitizensAsMates,
  parseCityState,
  reviveCitizen,
  runMassHealthCamp,
  serializeCityState,
  setCitizenIllness,
  setCityWeather,
  spawnCitizenAndStructure,
  updateBankBalance,
} from './cityStore.ts';

test('job catalog has 150+ roles including Police hierarchy, Hospital staff, Sacred Ghat, and Evil roles', () => {
  assert.ok(JOBS.length >= 150, `Expected >= 150 jobs, got ${JOBS.length}`);
  assert.ok(JOB_CATEGORIES.includes('Police & Law Force'));
  assert.ok(JOB_CATEGORIES.includes('Underworld & Evil Roles'));
  const ids = new Set(JOBS.map((j) => j.id));
  assert.equal(ids.size, JOBS.length, 'All job IDs must be unique');
  for (const requiredId of [
    'constable',
    'head_constable',
    'inspector_sho',
    'commissioner',
    'doctor',
    'nurse',
    'paramedic',
    'purohit_ghat',
    'bank_robber',
    'kidnapper',
  ]) {
    assert.ok(ids.has(requiredId), `Missing expected job id: ${requiredId}`);
  }
});

test('initial state includes Pankaj Tiwari (@pankaj_tiwari.0), 6 landmarks (incl. Shanti Dham), and individual AI brains', () => {
  const state = createInitialCityState();
  assert.equal(CITY_LANDMARKS.length, 6);
  assert.ok(CITY_LANDMARKS.some((l) => l.id === 'cremation_ground'));
  const pankaj = state.citizens.find((c) => c.username === '@pankaj_tiwari.0');
  assert.ok(pankaj, 'Pankaj Tiwari VIP resident must exist');
  assert.equal(pankaj.displayName, 'Pankaj Tiwari');
  assert.equal(pankaj.isVip, true);
  assert.ok(pankaj.brain.personality.length > 5);
  assert.ok(pankaj.brain.thought.length > 5);
});

test('killing, ambulance cremation at Shanti Dham, and reviving update logs, stats, and achievements', () => {
  const initial = createInitialCityState();
  const target = initial.citizens.find((c) => c.username === '@Arjun')!;
  const statsBefore = getCityStats(initial);

  const killed = killCitizen(initial, target.id, 'Sudden Heart Attack', 1000);
  assert.ok(killed);
  assert.equal(killed.cause, 'Sudden Heart Attack');
  assert.equal(getCityStats(killed.state).population, statsBefore.population - 1);
  assert.equal(getCityStats(killed.state).awaitingAmbulanceCount, 1);

  const cremated = markCitizenCremated(killed.state, target.id, 2000);
  assert.equal(getCityStats(cremated).crematedCount, 1);
  assert.equal(getCityStats(cremated).awaitingAmbulanceCount, 0);
  assert.equal(cremated.cremationLog.length, 1);
  assert.equal(cremated.cremationLog[0].username, '@Arjun');
  assert.ok(cremated.newsFeed[0].headline.includes('SHANTI DHAM'));

  const ach = evaluateAchievements(cremated);
  assert.ok(ach.achievements.find((a) => a.id === 'moksha_dignity')?.unlocked);

  const revived = reviveCitizen(cremated, target.id, 3000);
  assert.equal(getCityStats(revived).population, statsBefore.population);
  assert.equal(revived.citizens.find((c) => c.id === target.id)?.isCremated, false);
});

test('individual Gemini brain thoughts, chats, citizen search filters, and mayor upgrades work cleanly', () => {
  let state = createInitialCityState();
  const pankaj = state.citizens.find((c) => c.username === '@pankaj_tiwari.0')!;

  state = applyCitizenBrainThought(
    state,
    pankaj.id,
    {
      thought: 'Planning a grand riverside park expansion!',
      mood: 'Excited',
      activity: 'Inspecting Riverside',
      destination: 'park',
      memory: 'Planned riverside expansion.',
    },
    5000
  );
  assert.equal(state.aiBrainEvents, 1);
  assert.equal(state.citizens.find((c) => c.id === pankaj.id)?.brain.destination, 'park');

  state = applyCitizenBrainChat(
    state,
    pankaj.id,
    'How is the city?',
    {
      reply: 'Thriving, Mayor! Everyone loves the new metro line.',
      mood: 'Happy',
      activity: 'Chatting with Mayor',
      destination: 'mansion',
      memory: 'Talked with Mayor about the city.',
    },
    6000
  );
  assert.equal(state.aiBrainEvents, 2);
  assert.equal(state.citizens.find((c) => c.id === pankaj.id)?.brain.chatHistory.length, 2);

  // Quick-search & filter bar tests
  const sickOnly = filterCitizens(state.citizens, { healthStatus: 'sick' });
  assert.ok(sickOnly.length >= 2);
  const policeOnly = filterCitizens(state.citizens, { jobCategory: 'Police & Law Force' });
  assert.ok(policeOnly.length >= 2);
  const byName = filterCitizens(state.citizens, { query: 'pankaj' });
  assert.equal(byName.length, 1);

  // Mayor upgrades + Achievements
  state = runMassHealthCamp(state, 7000);
  assert.equal(filterCitizens(state.citizens, { healthStatus: 'sick' }).length, 0);
  state = distributeCityBonus(state, 50000, 8000);
  state = celebrateCityFestival(state, 9000);
  const milestones = evaluateAchievements(state);
  assert.ok(milestones.unlockedCount >= 5);
  assert.ok(milestones.totalXp > 0);
});

test('bank, illness, weather, spawning, mates, railway spline, and JSON backup round-trip cleanly', () => {
  let state = createInitialCityState();
  const arjun = state.citizens.find((c) => c.username === '@Arjun')!;
  state = openBankAccount(state, arjun.id, 10000, 1000);
  state = updateBankBalance(state, arjun.id, 50000, 2000);
  state = setCitizenIllness(state, arjun.id, 'Healthy', 3000);
  state = setCityWeather(state, 'rain', 4000);

  const spawned = spawnCitizenAndStructure(
    state,
    { username: 'Neha', gender: 'Female', structureType: 'tower', plotId: 'auto', jobId: 'purohit_ghat' },
    5000
  );
  assert.equal(spawned.ok, true);
  if (!spawned.ok) return;
  state = assignJobToCitizen(spawned.state, spawned.citizen.id, 'paramedic', 6000);
  const paired = pairCitizensAsMates(state, state.citizens[1].id, spawned.citizen.id, 7000);
  assert.equal(paired.ok, true);
  if (!paired.ok) return;

  const reparsed = parseCityState(serializeCityState(paired.state));
  assert.equal(reparsed.ok, true);
  if (reparsed.ok) {
    assert.equal(reparsed.state.weather, 'rain');
    assert.equal(reparsed.state.citizens.length, paired.state.citizens.length);
  }

  const pt = getRailwayPointAt(0.25);
  assert.ok(Number.isFinite(pt.x) && Number.isFinite(pt.z));
});
