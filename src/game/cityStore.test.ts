import test from 'node:test';
import assert from 'node:assert/strict';
import { JOBS, JOB_CATEGORIES } from '../data/jobs.ts';
import {
  CITY_LANDMARKS,
  CITY_PLOTS,
  CITY_STATION_T,
  FARMLANDS,
  HIGHWAY_Z_COORDS,
  VILLAGE_STATION_T,
  getRailwayPointAt,
  getRegionAt,
} from './cityLayout.ts';
import { evaluateAchievements } from './achievements.ts';
import {
  addMayorCommentToPost,
  applyCitizenBrainChat,
  applyCitizenBrainThought,
  applyWorldFreeWillBatch,
  assignJobToCitizen,
  celebrateCityFestival,
  createInitialCityState,
  createMayorSocialPost,
  distributeCityBonus,
  filterCitizens,
  getCityStats,
  killCitizen,
  markCitizenCremated,
  openBankAccount,
  pairCitizensAsMates,
  parseCityState,
  recordCitizenWorkIncome,
  recordTrainTripCompleted,
  reviveCitizen,
  runMassHealthCamp,
  serializeCityState,
  setCitizenIllness,
  setCityWeather,
  spawnCitizenAndStructure,
  spawnRandomCitizensBatch,
  toggleLikeSocialPost,
  updateBankBalance,
} from './cityStore.ts';

test('job catalog has 150+ roles including Police hierarchy, Hospital staff, Farmers, Sacred Ghat, and Evil roles', () => {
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
    'farmer',
    'dairy_farmer',
    'purohit_ghat',
    'bank_robber',
    'kidnapper',
  ]) {
    assert.ok(ids.has(requiredId), `Missing expected job id: ${requiredId}`);
  }
});

test('50x expanded world separates Live City and Kisanpur Village with 3 highways, 6 farmlands, 10 landmarks, and 24 starter citizens', () => {
  const state = createInitialCityState();
  assert.equal(CITY_LANDMARKS.length, 10);
  assert.equal(CITY_PLOTS.length, 33);
  assert.equal(FARMLANDS.length, 6);
  assert.equal(HIGHWAY_Z_COORDS.length, 3);
  assert.equal(state.citizens.length, 24);
  assert.ok(state.socialFeed.length >= 3, 'Initial CityGram social feed must be seeded');

  const stats = getCityStats(state);
  assert.equal(stats.population, 24);
  assert.ok(stats.cityPopulation >= 14);
  assert.ok(stats.villagePopulation >= 8);

  assert.equal(getRegionAt(0, 0), 'city');
  assert.equal(getRegionAt(95, 0), 'highway');
  assert.equal(getRegionAt(175, 0), 'village');
  assert.equal(getRegionAt(245, 0), 'farmland');

  const pankaj = state.citizens.find((c) => c.username === '@pankaj_tiwari.0');
  assert.ok(pankaj, 'Pankaj Tiwari VIP resident must exist');
  assert.equal(pankaj.displayName, 'Pankaj Tiwari');
  assert.equal(pankaj.isVip, true);
  assert.ok(pankaj.brain.personality.length > 5);

  const ramu = state.citizens.find((c) => c.username === '@RamuKisan');
  assert.ok(ramu, 'Kisanpur farmer @RamuKisan must exist');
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

test('multi-citizen Free-Will World Pulse, CityGram social feed, real work/farming earnings, and Intercity train trips work cleanly', () => {
  let state = createInitialCityState();
  const ramu = state.citizens.find((c) => c.username === '@RamuKisan')!;
  const arjun = state.citizens.find((c) => c.username === '@Arjun')!;
  const firstPostId = state.socialFeed[0].id;

  // 1. Apply batch autonomous Gemini Free-Will decisions (new post + cross-citizen comment + like)
  state = applyWorldFreeWillBatch(
    state,
    [
      {
        citizenId: ramu.id,
        thought: 'Golden wheat is ready for harvest today!',
        mood: 'Grateful',
        activity: 'Harvesting Wheat at Golden Wheat Fields',
        destination: 'farmlands',
        actionKind: 'farming',
        memory: 'Started golden wheat harvest in Kisanpur.',
        socialPost: 'Morning Kisanpur! Fresh golden wheat harvest starts now!',
        likePostId: firstPostId,
      },
      {
        citizenId: arjun.id,
        thought: 'Time to brew masala chai for morning train commuters!',
        mood: 'Excited',
        activity: 'Serving chai at City Central Junction',
        destination: 'city_station',
        actionKind: 'working',
        memory: 'Brewed morning chai at City Central Junction.',
        replyToPostId: firstPostId,
        replyText: 'Sending hot cutting chai from City Central!',
      },
    ],
    5000
  );

  assert.equal(state.aiBrainEvents, 2);
  assert.ok(state.socialFeed.some((p) => p.authorId === ramu.id && p.text.includes('golden wheat')));
  const repliedPost = state.socialFeed.find((p) => p.id === firstPostId)!;
  assert.ok(repliedPost.comments.some((c) => c.authorId === arjun.id));

  // 2. Mayor posts, likes, and replies on CityGram
  state = createMayorSocialPost(state, 'Welcome to the 50x World expansion!', 5500);
  const mayorPost = state.socialFeed[0];
  assert.equal(mayorPost.authorUsername, '@pankaj_tiwari.0');
  state = toggleLikeSocialPost(state, firstPostId);
  assert.equal(state.socialFeed.find((p) => p.id === firstPostId)?.likedByMayor, true);
  state = addMayorCommentToPost(state, mayorPost.id, 'Thank you everyone!', 5600);
  assert.equal(state.socialFeed[0].comments.length, 1);

  // 3. Real Work & Farm Harvest Income + Intercity Train Trip
  const balBefore = state.citizens.find((c) => c.id === ramu.id)!.bankBalance;
  state = recordCitizenWorkIncome(state, ramu.id, 5200, 'Harvested Golden Wheat Fields', true, 6000);
  const ramuAfter = state.citizens.find((c) => c.id === ramu.id)!;
  assert.equal(ramuAfter.bankBalance, balBefore + 5200);
  assert.equal(ramuAfter.shiftsCompleted, 1);
  assert.equal(state.totalHarvests, 1);

  state = recordTrainTripCompleted(state, arjun.id, 'Kisanpur Gram Station', 6500);
  assert.equal(state.totalTrainTrips, 1);

  // 4. Batch citizen spawner
  const batchRes = spawnRandomCitizensBatch(state, 5, undefined, 7000);
  assert.equal(batchRes.spawnedCount, 5);
  assert.equal(batchRes.state.citizens.length, state.citizens.length + 5);

  // 5. Region filters in Quick-Search
  const villageCitizens = filterCitizens(batchRes.state.citizens, {
    healthStatus: 'village',
    buildings: batchRes.state.buildings,
  });
  assert.ok(villageCitizens.length >= 8);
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
      reply: 'Thriving, Mayor! Everyone loves the Kisanpur Express.',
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
  const sickOnly = filterCitizens(state.citizens, { healthStatus: 'sick', buildings: state.buildings });
  assert.ok(sickOnly.length >= 2);
  const policeOnly = filterCitizens(state.citizens, {
    jobCategory: 'Police & Law Force',
    buildings: state.buildings,
  });
  assert.ok(policeOnly.length >= 2);
  const byName = filterCitizens(state.citizens, { query: 'pankaj', buildings: state.buildings });
  assert.equal(byName.length, 1);

  // Mayor upgrades + Achievements
  state = runMassHealthCamp(state, 7000);
  assert.equal(
    filterCitizens(state.citizens, { healthStatus: 'sick', buildings: state.buildings }).length,
    0
  );
  state = distributeCityBonus(state, 50000, 8000);
  state = celebrateCityFestival(state, 9000);
  const milestones = evaluateAchievements(state);
  assert.ok(milestones.unlockedCount >= 5);
  assert.ok(milestones.totalXp > 0);
});

test('bank, illness, weather, spawning, mates, Intercity railway stations, and JSON backup round-trip cleanly', () => {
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

  const cityStnPt = getRailwayPointAt(CITY_STATION_T);
  const villageStnPt = getRailwayPointAt(VILLAGE_STATION_T);
  assert.ok(Number.isFinite(cityStnPt.x) && Number.isFinite(cityStnPt.z));
  assert.ok(Number.isFinite(villageStnPt.x) && Number.isFinite(villageStnPt.z));
  assert.ok(villageStnPt.x > cityStnPt.x + 120, 'Kisanpur station must be far east of Live City station');
});
