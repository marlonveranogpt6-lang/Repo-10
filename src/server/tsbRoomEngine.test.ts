import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { GameRoomEngine, type SocketLike } from './gameRoomEngine.ts';
import type { ArenaSnapshot, RoomState, ServerMessage } from '../shared/gameData.ts';

class MockSocket implements SocketLike {
  public readyState = 1;
  public messages: ServerMessage[] = [];
  public send(data: string): void {
    this.messages.push(JSON.parse(data) as ServerMessage);
  }
  public latestRoom(): RoomState | undefined {
    for (let i = this.messages.length - 1; i >= 0; i--) {
      const m = this.messages[i];
      if (m.type === 'room:joined' || m.type === 'room:state') return m.room;
    }
    return undefined;
  }
  public latestSnapshot(): ArenaSnapshot | undefined {
    for (let i = this.messages.length - 1; i >= 0; i--) {
      const m = this.messages[i];
      if (m.type === 'game:snapshot') return m.snapshot;
    }
    return undefined;
  }
  public latestPresence() {
    for (let i = this.messages.length - 1; i >= 0; i--) {
      const m = this.messages[i];
      if (m.type === 'tsb:presence') return m;
    }
    return undefined;
  }
}

function stepSeconds(engine: GameRoomEngine, startMs: number, seconds: number, stepMs = 50): number {
  let now = startMs;
  const steps = Math.round((seconds * 1000) / stepMs);
  for (let i = 0; i < steps; i++) {
    now += stepMs;
    engine.step(now);
  }
  return now;
}

describe('TSB Battlegrounds Server Room Integration', () => {
  it('spawns instantly into live TSB1 combat room and tracks live ONLINE IN TSB count', () => {
    const engine = new GameRoomEngine({ autoTick: false });
    const s1 = new MockSocket();
    const s2 = new MockSocket();
    engine.registerSocket(s1);
    engine.registerSocket(s2);

    assert.equal(s1.latestPresence()?.onlineCount, 0);

    engine.dispatchMessage(s1, { type: 'room:joinTsb', playerName: 'Alpha', fighterId: 'prime' });
    const joined1 = s1.messages.find((m) => m.type === 'room:joined');
    assert.ok(joined1);
    assert.equal(s1.latestRoom()?.phase, 'combat');
    assert.equal(s1.latestRoom()?.mapId, 'tsb_arena');
    assert.equal(s1.latestRoom()?.gameMode, 'tsb_battlegrounds');
    assert.equal(s1.latestPresence()?.onlineCount, 1);

    engine.dispatchMessage(s2, { type: 'room:joinTsb', playerName: 'Beta', fighterId: 'jm' });
    assert.equal(s1.latestPresence()?.onlineCount, 2);
    assert.equal(s2.latestSnapshot()?.actors.filter((a) => a.isDummy).length, 2);
    assert.equal(s2.latestSnapshot()?.tsbOnlineCount, 2);

    engine.disconnectSocket(s2);
    assert.equal(s1.latestPresence()?.onlineCount, 1);
  });

  it('supports out-of-combat character switching, AI count toggle, and dummy modes', () => {
    const engine = new GameRoomEngine({ autoTick: false });
    const s1 = new MockSocket();
    engine.dispatchMessage(s1, { type: 'room:joinTsb', playerName: 'Tester', fighterId: 'prime' });

    engine.dispatchMessage(s1, { type: 'tsb:switchCharacter', fighterId: 'khen', skinId: 'special' });
    const snap1 = s1.latestSnapshot()!;
    const playerActor = snap1.actors.find((a) => a.name === 'Tester')!;
    assert.equal(playerActor.fighterId, 'khen');
    assert.equal(playerActor.skinId, 'special');
    assert.equal(playerActor.hp, 100);

    engine.dispatchMessage(s1, { type: 'tsb:dummyConfig', mode: 'auto_block' });
    engine.dispatchMessage(s1, { type: 'tsb:setAiCount', count: 3 });
    const snap2 = s1.latestSnapshot()!;
    assert.equal(snap2.tsbDummyMode, 'auto_block');
    assert.equal(snap2.tsbAiCount, 3);
    assert.equal(snap2.actors.filter((a) => a.isBot && !a.isDummy).length, 3);
  });

  it('executes 4-hit M1 ragdoll, awards KO coins, and respawns victim in 3.0 seconds', () => {
    const engine = new GameRoomEngine({ autoTick: false });
    const s1 = new MockSocket();
    const s2 = new MockSocket();
    engine.dispatchMessage(s1, { type: 'room:joinTsb', playerName: 'Attacker', fighterId: 'prime' });
    engine.dispatchMessage(s2, { type: 'room:joinTsb', playerName: 'Defender', fighterId: 'damen' });

    // Position Attacker directly facing Defender in open West-MID concrete avenue (outside MID Fountain at 0,0)
    const r = (engine as unknown as { rooms: Map<string, { actors: Array<{ playerId: string; x: number; z: number; rotY: number; hp: number }> }> }).rooms.get('TSB1')!;
    const a1 = r.actors.find((a) => a.playerId.startsWith('tsbp'))!;
    const a2 = r.actors.filter((a) => a.playerId.startsWith('tsbp'))[1]!;
    a1.x = -12;
    a1.z = 0;
    a1.rotY = 0;
    a2.x = -12;
    a2.z = 2.0;
    a2.hp = 100;

    let t = Date.now();
    // Weighted 4-hit M1 chain: 3 + 3 + 4 + 4 = 14 damage
    const stepDurs = [0.42, 0.42, 0.46, 0.70];
    for (let step = 0; step < 4; step++) {
      engine.dispatchMessage(s1, { type: 'game:ability', slot: 0, aimYaw: 0, shiftLock: true });
      t = stepSeconds(engine, t, stepDurs[step]);
    }
    const postM1Snap = s1.latestSnapshot()!;
    const defPost = postM1Snap.actors.find((a) => a.playerId === a2.playerId)!;
    assert.equal(defPost.hp, 86);
    assert.ok((defPost.tsbRagdollTimer ?? 0) > 0.5);

    // Test Evasive clears ragdoll!
    engine.dispatchMessage(s2, { type: 'game:dash', dashDir: 'evasive', moveX: 1, moveZ: 0 });
    t = stepSeconds(engine, t, 0.1);
    const postEvasive = s2.latestSnapshot()!.actors.find((a) => a.playerId === a2.playerId)!;
    assert.equal(postEvasive.tsbRagdollTimer, 0);
    assert.ok((postEvasive.tsbEvasiveCooldown ?? 0) > 15);

    // Let Evasive momentum & i-frames expire before finisher
    t = stepSeconds(engine, t, 0.6);

    // Reduce Defender HP to 3 and finish with Crimson Normal Punch (slot 7 -> skill 4)
    a2.hp = 3;
    a2.x = a1.x;
    a2.z = a1.z + 2.5;
    engine.dispatchMessage(s1, { type: 'game:ability', slot: 7, aimYaw: 0, shiftLock: true });
    t = stepSeconds(engine, t, 0.55);

    const coinReward = s1.messages.find((m) => m.type === 'tsb:coinReward');
    assert.ok(coinReward && coinReward.coins === 25);

    const koSnap = s2.latestSnapshot()!.actors.find((a) => a.playerId === a2.playerId)!;
    assert.equal(koSnap.isKO, true);
    assert.ok((koSnap.tsbRespawnTimer ?? 0) > 0);

    // Advance past 3.0s -> Defender respawns automatically with 100 HP!
    t = stepSeconds(engine, t, 3.2);
    const respawnSnap = s2.latestSnapshot()!.actors.find((a) => a.playerId === a2.playerId)!;
    assert.equal(respawnSnap.isKO, false);
    assert.equal(respawnSnap.hp, 100);
  });

  it('triggers JM & Khen counters when struck during counter stance, while Prime/Marjohn/Damen have no counters', () => {
    const engine = new GameRoomEngine({ autoTick: false });
    const s1 = new MockSocket();
    const s2 = new MockSocket();
    engine.dispatchMessage(s1, { type: 'room:joinTsb', playerName: 'Attacker', fighterId: 'prime' });
    engine.dispatchMessage(s2, { type: 'room:joinTsb', playerName: 'Counterer', fighterId: 'jm' });

    const r = (engine as unknown as { rooms: Map<string, { actors: Array<{ playerId: string; x: number; z: number; rotY: number }> }> }).rooms.get('TSB1')!;
    const a1 = r.actors.find((a) => a.playerId.startsWith('tsbp'))!;
    const a2 = r.actors.filter((a) => a.playerId.startsWith('tsbp'))[1]!;
    a1.x = 0;
    a1.z = 0;
    a1.rotY = 0;
    a2.x = 0;
    a2.z = 2.0;

    let t = Date.now();
    // Counterer activates Dragon Counter (slot 7 -> skill 4)
    engine.dispatchMessage(s2, { type: 'game:ability', slot: 7, aimYaw: Math.PI });
    t = stepSeconds(engine, t, 0.1);
    assert.equal(s2.latestSnapshot()!.actors.find((a) => a.playerId === a2.playerId)!.actionState, 'counter_stance');

    // Attacker throws M1 (0.11s windup) -> triggers Dragon Counter!
    engine.dispatchMessage(s1, { type: 'game:ability', slot: 0, aimYaw: 0, shiftLock: true });
    t = stepSeconds(engine, t, 0.2);

    const postAtk = s1.latestSnapshot()!.actors.find((a) => a.playerId === a1.playerId)!;
    assert.equal(postAtk.hp, 84); // 16 damage from Dragon Counter
    assert.ok((postAtk.tsbRagdollTimer ?? 0) > 0.5);
  });

  it('enforces exact right-hand camera-relative side dash, 2-stage back roll, cartwheel front dash variants, and grounded stop/M1 slowdown', () => {
    const engine = new GameRoomEngine({ autoTick: false });
    const s1 = new MockSocket();
    engine.dispatchMessage(s1, { type: 'room:joinTsb', playerName: 'Dasher', fighterId: 'khen' });
    const r = (engine as unknown as { rooms: Map<string, { actors: Array<{ playerId: string; x: number; z: number; rotY: number }> }> }).rooms.get('TSB1')!;
    const a1 = r.actors.find((a) => a.playerId.startsWith('tsbp'))!;
    a1.x = 0;
    a1.z = 0;

    let t = Date.now();

    // Camera looking -Z (aimYaw = Math.PI): screen-right (+camRight) is +X, screen-left (-camRight) is -X
    engine.dispatchMessage(s1, { type: 'game:dash', dashDir: 'right', aimYaw: Math.PI });
    t = stepSeconds(engine, t, 0.1);
    assert.ok(a1.x > 1.0, `Expected +X screen-right dash when looking -Z, got x=${a1.x}`);

    // Wait out 2.0s side dash CD, test left dash (-X)
    t = stepSeconds(engine, t, 2.1);
    const startX = a1.x;
    engine.dispatchMessage(s1, { type: 'game:dash', dashDir: 'left', aimYaw: Math.PI });
    t = stepSeconds(engine, t, 0.1);
    assert.ok(a1.x < startX - 1.0, `Expected -X screen-left dash when looking -Z, got x=${a1.x}`);

    // Wait out CD and test 2-stage Back Roll along -camForward (+Z when looking -Z)
    t = stepSeconds(engine, t, 5.1);
    const startZ = a1.z;
    engine.dispatchMessage(s1, { type: 'game:dash', dashDir: 'back', aimYaw: Math.PI });
    t = stepSeconds(engine, t, 0.1);
    assert.equal(s1.latestSnapshot()!.actors.find((a) => a.playerId === a1.playerId)!.tsbDashSubType, 'back_roll');
    assert.equal(s1.latestSnapshot()!.actors.find((a) => a.playerId === a1.playerId)!.tsbDashStage, 1);
    t = stepSeconds(engine, t, 0.2);
    assert.equal(s1.latestSnapshot()!.actors.find((a) => a.playerId === a1.playerId)!.tsbDashStage, 2);
    assert.ok(a1.z > startZ + 3.0, 'Back roll should displace along -camForward (+Z)');

    // Default Front Dash style is Grounded Superman Dash!
    t = stepSeconds(engine, t, 5.1);
    assert.equal(s1.latestSnapshot()!.actors.find((a) => a.playerId === a1.playerId)!.tsbFrontDashStyle, 'superman');
    engine.dispatchMessage(s1, { type: 'game:dash', dashDir: 'front', aimYaw: Math.PI });
    t = stepSeconds(engine, t, 0.08);
    assert.equal(s1.latestSnapshot()!.actors.find((a) => a.playerId === a1.playerId)!.tsbDashSubType, 'front_superman');

    // Choose Pure Cartwheel Front Dash style & verify mid-dash Space cancel on Cartwheel+Punch
    t = stepSeconds(engine, t, 5.1);
    engine.dispatchMessage(s1, { type: 'tsb:setFrontDashStyle', style: 'pure_cartwheel' });
    t = stepSeconds(engine, t, 0.05);
    assert.equal(s1.latestSnapshot()!.actors.find((a) => a.playerId === a1.playerId)!.tsbFrontDashStyle, 'pure_cartwheel');
    engine.dispatchMessage(s1, { type: 'game:dash', dashDir: 'front', aimYaw: Math.PI });
    t = stepSeconds(engine, t, 0.1);
    assert.equal(s1.latestSnapshot()!.actors.find((a) => a.playerId === a1.playerId)!.tsbDashSubType, 'front_pure_cartwheel');

    // Switch to Cartwheel + Punch and cancel mid-dash with Space -> cartwheel_evade
    t = stepSeconds(engine, t, 5.1);
    engine.dispatchMessage(s1, { type: 'tsb:setFrontDashStyle', style: 'cartwheel_punch' });
    engine.dispatchMessage(s1, { type: 'game:dash', dashDir: 'front', aimYaw: Math.PI });
    t = stepSeconds(engine, t, 0.05);
    engine.dispatchMessage(s1, { type: 'game:jump' });
    t = stepSeconds(engine, t, 0.05);
    assert.equal(s1.latestSnapshot()!.actors.find((a) => a.playerId === a1.playerId)!.tsbDashSubType, 'cartwheel_evade');

    // Verify M1 sets tsbM1SlowdownActive=true during swing and clears after recovery
    t = stepSeconds(engine, t, 0.5);
    engine.dispatchMessage(s1, { type: 'game:ability', slot: 0, aimYaw: Math.PI, shiftLock: true });
    t = stepSeconds(engine, t, 0.1);
    assert.equal(s1.latestSnapshot()!.actors.find((a) => a.playerId === a1.playerId)!.tsbM1SlowdownActive, true);
    t = stepSeconds(engine, t, 0.4);
    assert.equal(s1.latestSnapshot()!.actors.find((a) => a.playerId === a1.playerId)!.tsbM1SlowdownActive, false);
  });

  it('supports Side-Dash M1 cancel snap, Jump-Cancel Momentum Hop, Dash-to-Skill cancel, and C-dash curving', () => {
    const engine = new GameRoomEngine({ autoTick: false });
    const s1 = new MockSocket();
    const s2 = new MockSocket();
    engine.dispatchMessage(s1, { type: 'room:joinTsb', playerName: 'TechUser', fighterId: 'prime' });
    engine.dispatchMessage(s2, { type: 'room:joinTsb', playerName: 'Target', fighterId: 'jm' });

    const r = (engine as unknown as { rooms: Map<string, { actors: Array<{ playerId: string; x: number; z: number; y: number; vx: number; vz: number; rotY: number; hp: number }> }> }).rooms.get('TSB1')!;
    const a1 = r.actors.find((a) => a.playerId.startsWith('tsbp'))!;
    const a2 = r.actors.filter((a) => a.playerId.startsWith('tsbp'))[1]!;
    a1.x = 0;
    a1.z = 0;
    a2.x = 2.5;
    a2.z = -1.8;
    a2.hp = 100;

    let t = Date.now();

    // 1. Side Dash right + pan camera yaw -> C/L-dash curving changes velocity vector smoothly
    engine.dispatchMessage(s1, { type: 'game:dash', dashDir: 'right', aimYaw: Math.PI });
    t = stepSeconds(engine, t, 0.05);
    const vxBefore = a1.vx;
    engine.dispatchMessage(s1, { type: 'game:input', seq: 2, moveX: 0, moveZ: 0, aimYaw: Math.PI * 0.5, aimPitch: 0 });
    t = stepSeconds(engine, t, 0.1);
    assert.ok(a1.vz > 4, `Expected dash velocity to curve into +Z when camera turns to PI/2, got vz=${a1.vz}`);
    assert.ok(Math.abs(a1.vx) < Math.abs(vxBefore) + 1);

    // 2. Side-Dash M1 Cancel Tech: pressing M1 mid-Side Dash cancels into Hit 1 snapped to aimYaw
    engine.dispatchMessage(s1, { type: 'game:ability', slot: 0, aimYaw: 0.4, shiftLock: true });
    t = stepSeconds(engine, t, 0.05);
    const postCancelSnap = s1.latestSnapshot()!.actors.find((a) => a.playerId === a1.playerId)!;
    assert.equal(postCancelSnap.actionState, 'attack');
    assert.ok(Math.abs(postCancelSnap.rotY - 0.4) < 0.05);

    // 3. Jump-Cancel Momentum Hop: press Space in final 0.10s of Side Dash -> launches airborne hop carrying dash speed
    t = stepSeconds(engine, t, 2.2);
    engine.dispatchMessage(s1, { type: 'game:dash', dashDir: 'left', aimYaw: Math.PI });
    t = stepSeconds(engine, t, 0.22); // actionTimer is ~0.06s remaining (<= 0.10s window)
    engine.dispatchMessage(s1, { type: 'game:jump' });
    t = stepSeconds(engine, t, 0.05);
    const hopSnap = s1.latestSnapshot()!.actors.find((a) => a.playerId === a1.playerId)!;
    assert.equal(hopSnap.grounded, false);
    assert.ok(Math.abs(hopSnap.vx) > 10, `Expected jump-cancel hop to preserve dash speed, got vx=${hopSnap.vx}`);

    // Wait to land & cooldown, then verify Dash-to-Skill Momentum Cancel (Q -> Skill 1)
    t = stepSeconds(engine, t, 2.5);
    engine.dispatchMessage(s1, { type: 'game:dash', dashDir: 'right', aimYaw: Math.PI });
    t = stepSeconds(engine, t, 0.05);
    engine.dispatchMessage(s1, { type: 'game:ability', slot: 2, aimYaw: Math.PI, shiftLock: true });
    t = stepSeconds(engine, t, 0.05);
    const skillMomSnap = s1.latestSnapshot()!.actors.find((a) => a.playerId === a1.playerId)!;
    assert.equal(skillMomSnap.actionState, 'skill');
    assert.ok(Math.hypot(skillMomSnap.vx, skillMomSnap.vz) > 10, 'Expected Q->Skill cancel to preserve dash glide momentum');
  });

  it('moves at equal full speed in all 360° directions (forward, back, left, right, partial tilt) with Shift-Lock ON', () => {
    const engine = new GameRoomEngine({ autoTick: false });
    const s1 = new MockSocket();
    engine.dispatchMessage(s1, { type: 'room:joinTsb', playerName: 'Mover', fighterId: 'jm' });
    const r = (engine as unknown as {
      rooms: Map<string, { actors: Array<{ playerId: string; x: number; z: number; vx: number; vz: number; rotY: number }> }>;
    }).rooms.get('TSB1')!;
    const a1 = r.actors.find((a) => a.playerId.startsWith('tsbp'))!;
    a1.x = 0;
    a1.z = 0;

    let t = Date.now();
    const aimYaw = Math.PI; // looking -Z

    // Forward (-Z) at 100% (10.6)
    engine.dispatchMessage(s1, { type: 'game:input', seq: 1, moveX: 0, moveZ: -1, aimYaw, shiftLock: true });
    t = stepSeconds(engine, t, 0.15);
    const fwdSpeed = Math.hypot(a1.vx, a1.vz);
    assert.ok(Math.abs(fwdSpeed - 10.6) < 0.25, `Expected fwd speed ~10.6, got ${fwdSpeed}`);
    assert.ok(a1.vz < -9.5);
    assert.ok(Math.abs(a1.rotY - aimYaw) < 0.05);

    // Backward (+Z) in Shift-Lock uses 85% backpedal speed (~9.01) and keeps rotY locked to aimYaw
    engine.dispatchMessage(s1, { type: 'game:input', seq: 2, moveX: 0, moveZ: 0.45, aimYaw, shiftLock: true });
    t = stepSeconds(engine, t, 0.15);
    const backSpeed = Math.hypot(a1.vx, a1.vz);
    assert.ok(Math.abs(backSpeed - 9.01) < 0.3, `Expected Shift-Lock backpedal speed ~9.01 (85%), got ${backSpeed}`);
    assert.ok(a1.vz > 8.2);
    assert.ok(Math.abs(a1.rotY - aimYaw) < 0.05);

    // Backward (+Z) in Free-Orbit (shiftLock: false) rotates toward wishDir at 100% (10.6)
    engine.dispatchMessage(s1, { type: 'game:input', seq: 3, moveX: 0, moveZ: 1, aimYaw, shiftLock: false });
    t = stepSeconds(engine, t, 0.15);
    const freeBackSpeed = Math.hypot(a1.vx, a1.vz);
    assert.ok(Math.abs(freeBackSpeed - 10.6) < 0.25, `Expected Free-Orbit back speed ~10.6, got ${freeBackSpeed}`);

    // Left (-X) even with partial edge pull (-0.45) matches full speed (10.6)
    engine.dispatchMessage(s1, { type: 'game:input', seq: 4, moveX: -0.45, moveZ: 0, aimYaw, shiftLock: true });
    t = stepSeconds(engine, t, 0.15);
    const leftSpeed = Math.hypot(a1.vx, a1.vz);
    assert.ok(Math.abs(leftSpeed - 10.6) < 0.25, `Expected left speed ~10.6, got ${leftSpeed}`);
    assert.ok(a1.vx < -9.5);
    assert.ok(Math.abs(a1.rotY - aimYaw) < 0.05);

    // Right (+X)
    engine.dispatchMessage(s1, { type: 'game:input', seq: 5, moveX: 1, moveZ: 0, aimYaw, shiftLock: true });
    t = stepSeconds(engine, t, 0.15);
    const rightSpeed = Math.hypot(a1.vx, a1.vz);
    assert.ok(Math.abs(rightSpeed - 10.6) < 0.25, `Expected right speed ~10.6, got ${rightSpeed}`);
    assert.ok(a1.vx > 9.5);
    assert.ok(Math.abs(a1.rotY - aimYaw) < 0.05);
  });

  it('keeps M1 swings planted (minimal forward displacement) and enforces honest 2.8u forward OBB reach', () => {
    const engine = new GameRoomEngine({ autoTick: false });
    const s1 = new MockSocket();
    const s2 = new MockSocket();
    engine.dispatchMessage(s1, { type: 'room:joinTsb', playerName: 'Planted', fighterId: 'prime' });
    engine.dispatchMessage(s2, { type: 'room:joinTsb', playerName: 'Distant', fighterId: 'jm' });

    const r = (engine as unknown as {
      rooms: Map<string, { actors: Array<{ playerId: string; x: number; z: number; rotY: number; hp: number }> }>;
    }).rooms.get('TSB1')!;
    const a1 = r.actors.find((a) => a.playerId.startsWith('tsbp'))!;
    const a2 = r.actors.filter((a) => a.playerId.startsWith('tsbp'))[1]!;
    a1.x = -12;
    a1.z = 0;
    a1.rotY = 0;
    a2.x = -12;
    a2.z = 3.6; // Clearly outside honest 2.8u + 0.15u OBB reach even after 4 planted microsteps
    a2.hp = 100;

    let t = Date.now();
    for (let step = 0; step < 4; step++) {
      engine.dispatchMessage(s1, { type: 'game:ability', slot: 0, aimYaw: 0, shiftLock: true });
      t = stepSeconds(engine, t, 0.45);
    }
    assert.ok(a1.z < 0.6, `Planted 4-hit M1 chain should advance < 0.6u total, advanced ${a1.z}`);
    assert.equal(a2.hp, 100, 'Out-of-range enemy at 3.6u must NOT get vacuum-hit by planted M1');
  });

  it('suppresses Jump mid-chain for foolproof Mini-Uppercut, allows Downslam after Hit 3, catches bounce roll, and respawns destructible trees in 14s', () => {
    const engine = new GameRoomEngine({ autoTick: false });
    const s1 = new MockSocket();
    const s2 = new MockSocket();
    engine.dispatchMessage(s1, { type: 'room:joinTsb', playerName: 'ComboKing', fighterId: 'prime' });
    engine.dispatchMessage(s2, { type: 'room:joinTsb', playerName: 'Target', fighterId: 'jm' });

    const r = (engine as unknown as {
      rooms: Map<
        string,
        {
          actors: Array<{ playerId: string; x: number; z: number; y: number; rotY: number; hp: number; grounded: boolean }>;
          obstacles: Array<{ id: string; destructible: boolean; destroyed: boolean; hp: number; maxHp: number }>;
        }
      >;
    }).rooms.get('TSB1')!;
    const a1 = r.actors.find((a) => a.playerId.startsWith('tsbp'))!;
    const a2 = r.actors.filter((a) => a.playerId.startsWith('tsbp'))[1]!;
    a1.x = -14;
    a1.z = 0;
    a1.rotY = 0;
    a2.x = -14;
    a2.z = 2.0;
    a2.hp = 100;

    let t = Date.now();
    // 1) M1 hits 1..3 while attempting game:jump mid-chain -> attacker stays grounded, then 4th hit triggers Mini-Uppercut!
    for (let step = 0; step < 3; step++) {
      engine.dispatchMessage(s1, { type: 'game:ability', slot: 0, aimYaw: 0, shiftLock: true, jumpHeld: true });
      engine.dispatchMessage(s1, { type: 'game:jump' });
      t = stepSeconds(engine, t, 0.42);
      assert.equal(a1.grounded, true, `Jump must be suppressed mid-chain step ${step + 1}`);
    }
    engine.dispatchMessage(s1, { type: 'game:ability', slot: 0, aimYaw: 0, shiftLock: true, jumpHeld: true });
    t = stepSeconds(engine, t, 0.25);
    const upperTarget = s1.latestSnapshot()!.actors.find((a) => a.playerId === a2.playerId)!;
    assert.ok(upperTarget.y > 0.5, `Mini-Uppercut should launch victim upward, got y=${upperTarget.y}`);

    // Wait for victim to land and recovery
    t = stepSeconds(engine, t, 1.5);
    a1.x = -14;
    a1.z = 0;
    a2.x = -14;
    a2.z = 2.0;
    a2.hp = 100;

    // 2) M1 hits 1..3, wait Hit 3 recovery, fresh game:jump succeeds, then 4th M1 triggers Downslam -> standing M1 catches ground bounce while blocking Evasive!
    for (let step = 0; step < 3; step++) {
      engine.dispatchMessage(s1, { type: 'game:ability', slot: 0, aimYaw: 0, shiftLock: true, jumpHeld: false });
      t = stepSeconds(engine, t, 0.45);
    }
    engine.dispatchMessage(s1, { type: 'game:jump' });
    t = stepSeconds(engine, t, 0.12);
    assert.equal(a1.grounded, false, 'Fresh jump after Hit 3 recovery must succeed');
    engine.dispatchMessage(s1, { type: 'game:ability', slot: 0, aimYaw: 0, shiftLock: true });
    t = stepSeconds(engine, t, 0.30);

    // Target is in Downslam 0.75s roll state -> Evasive Q is blocked!
    const preEvasiveHp = a2.hp;
    engine.dispatchMessage(s2, { type: 'game:dash', dashDir: 'evasive' });
    t = stepSeconds(engine, t, 0.05);
    const rollSnap = s2.latestSnapshot()!.actors.find((a) => a.playerId === a2.playerId)!;
    assert.equal(rollSnap.tsbEvasiveCooldown, 0, 'Evasive must NOT activate during Downslam un-evadable bounce roll');

    // Attacker lands and catches rolling target with standing M1 Hit 1!
    t = stepSeconds(engine, t, 0.25);
    a1.x = a2.x;
    a1.z = a2.z - 1.5;
    a1.rotY = 0;
    engine.dispatchMessage(s1, { type: 'game:ability', slot: 0, aimYaw: 0, shiftLock: true });
    t = stepSeconds(engine, t, 0.20);
    assert.ok(a2.hp < preEvasiveHp, 'Standing M1 Hit 1 should catch Downslam ground-bounce roll');

    // 3) Hold variant on Prime Skill 2 & 14s Destructible Tree respawn
    t = stepSeconds(engine, t, 1.0);
    a1.x = -14;
    a1.z = 0;
    a2.x = -14;
    a2.z = 2.0;
    const hpBeforeHold = a2.hp;
    engine.dispatchMessage(s1, { type: 'game:ability', slot: 3, aimYaw: 0, shiftLock: true, isHoldVariant: true });
    t = stepSeconds(engine, t, 0.35);
    assert.equal(a2.hp, hpBeforeHold - 18, 'Prime Skill 2 Hold variant should deal 18 damage');

    const tree = r.obstacles.find((o) => o.id === 'tsb-tree-a1')!;
    tree.destroyed = true;
    tree.hp = 0;
    t = stepSeconds(engine, t, 14.2);
    assert.equal(tree.destroyed, false, 'Destructible TSB tree should respawn after 14s');
    assert.equal(tree.hp, tree.maxHp);
  });
});



