import test from 'node:test';
import assert from 'node:assert/strict';
import { JOBS } from '../data/jobs';
import { CITY_PLOTS, getRailwayPointAt } from './cityLayout';
import {
  assignJobToCitizen,
  createInitialCityState,
  getCityStats,
  pairCitizensAsMates,
  parseCityState,
  searchJobs,
  serializeCityState,
  spawnCitizenAndStructure,
  unpairCitizen,
} from './cityStore';

test('job catalog contains 100+ distinct real-world and desi professions', () => {
  assert.ok(JOBS.length >= 100, `Expected >= 100 jobs, got ${JOBS.length}`);
  const uniqueIds = new Set(JOBS.map((j) => j.id));
  assert.equal(uniqueIds.size, JOBS.length, 'Job IDs must be unique');
  const chai = searchJobs('Chaiwala');
  assert.equal(chai.length, 1);
  assert.equal(chai[0].id, 'chaiwala');
  const dhobi = searchJobs('Dhobi');
  assert.equal(dhobi.length, 1);
});

test('initial city state has valid seed citizens, houses, towers, and stats', () => {
  const state = createInitialCityState();
  const stats = getCityStats(state);
  assert.equal(stats.population, 8);
  assert.equal(stats.towers, 1);
  assert.equal(stats.houses, 5); // 2 cabins + 3 red-roof houses
  assert.equal(stats.pairedCouples, 1);
  assert.equal(CITY_PLOTS.length, 24);
});

test('spawning wooden cabin, red-roof house, and shared high-rise tower flats works', () => {
  let state = createInitialCityState();

  // Reject empty username
  const bad = spawnCitizenAndStructure(state, {
    username: '   ',
    gender: 'Male',
    structureType: 'cabin',
    plotId: 'auto',
  });
  assert.equal(bad.ok, false);

  // Spawn Red-Roof House on specific empty plot #2
  const res1 = spawnCitizenAndStructure(
    state,
    {
      username: 'Aarav',
      gender: 'Male',
      structureType: 'house',
      plotId: 2,
      jobId: 'chaiwala',
    },
    1000
  );
  assert.equal(res1.ok, true);
  if (!res1.ok) return;
  state = res1.state;
  assert.equal(res1.citizen.username, '@Aarav');
  assert.equal(res1.building.plotId, 2);
  assert.equal(getCityStats(state).houses, 6);
  assert.equal(getCityStats(state).population, 9);

  // Spawn another citizen into the existing High-Rise Tower b_tower_1
  const res2 = spawnCitizenAndStructure(
    state,
    {
      username: 'Neha',
      gender: 'Female',
      structureType: 'tower',
      plotId: 'tower:b_tower_1',
    },
    2000
  );
  assert.equal(res2.ok, true);
  if (!res2.ok) return;
  state = res2.state;
  assert.equal(res2.building.id, 'b_tower_1');
  assert.equal(res2.citizen.flatNumber, 3); // Arjun (#1), Ananya (#2), Neha (#3)
  assert.equal(getCityStats(state).towers, 1);
  assert.equal(getCityStats(state).population, 10);
});

test('assigning job and pairing/unpairing mates updates home sharing cleanly', () => {
  let state = createInitialCityState();
  state = assignJobToCitizen(state, 'c_3', 'dhobi');
  const arjun = state.citizens.find((c) => c.id === 'c_3');
  assert.equal(arjun?.jobId, 'dhobi');

  const pairRes = pairCitizensAsMates(state, 'c_3', 'c_5');
  assert.equal(pairRes.ok, true);
  if (!pairRes.ok) return;
  state = pairRes.state;
  const a = state.citizens.find((c) => c.id === 'c_3')!;
  const b = state.citizens.find((c) => c.id === 'c_5')!;
  assert.equal(a.mateId, 'c_5');
  assert.equal(b.mateId, 'c_3');
  assert.equal(b.buildingId, a.buildingId);
  assert.equal(getCityStats(state).pairedCouples, 2);

  state = unpairCitizen(state, 'c_3');
  assert.equal(getCityStats(state).pairedCouples, 1);
});

test('JSON serialization and import round-trips city state cleanly', () => {
  const initial = createInitialCityState();
  const json = serializeCityState({ ...initial, isNight: true });
  const parsed = parseCityState(json);
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.equal(parsed.state.citizens.length, initial.citizens.length);
  assert.equal(parsed.state.buildings.length, initial.buildings.length);
  assert.equal(parsed.state.isNight, true);

  const invalid = parseCityState('{not valid json');
  assert.equal(invalid.ok, false);
});

test('railway spline loops continuously around city perimeter', () => {
  const p0 = getRailwayPointAt(0);
  const p1 = getRailwayPointAt(1);
  assert.ok(Math.abs(p0.x - p1.x) < 0.001);
  assert.ok(Math.abs(p0.z - p1.z) < 0.001);
});
