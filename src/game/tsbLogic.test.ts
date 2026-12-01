import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TSB_ARENA_OBSTACLES,
  TSB_BACKPEDAL_SPEED_MULT,
  TSB_BASE_MOVE_SPEED,
  TSB_BLACK_FLASH_DAMAGE,
  TSB_CAMERA_CONFIG,
  TSB_CHARACTER_KITS,
  TSB_CRIT_M1_DAMAGE,
  TSB_DASH_CONFIG,
  TSB_DOWNSLAM,
  TSB_M1_MICRO_STEP,
  TSB_M1_OBB,
  TSB_M1_STEPS,
  TSB_M1_WALK_SLOW_MULT,
  TSB_MAX_HP,
  TSB_MINI_UPPERCUT,
  TSB_WALL_COMBO,
  TSB_WHIFF_BLOCK_LOCKOUT_SEC,
  canBranchFrontDashToCartwheel,
  canTriggerTsbJumpCancelHop,
  clampTsbCameraPitch,
  clampTsbCameraZoom,
  computeSideDashCounterPosition,
  computeTsbCameraBasis,
  computeTsbCameraWorldWishDir,
  computeTsbFrontDashDamage,
  computeTsbSideDashDistance,
  computeTsbTerrainCameraPullIn,
  findNearestWallForCombo,
  getTsbSkillSpec,
  isTargetInsideForwardObb,
  isTsbHoldSlot,
  isWithinFrontalBlockCone,
  resolveEmpoweredM1Tier,
  resolveTsbBlockOutcome,
  resolveTsbDashDirection,
  resolveTsbDashDirectionFromCameraIntent,
  resolveTsbDashMomentumCancel,
  resolveTsbDirectionalSpeedMult,
  resolveTsbMoveInputVector,
  shouldSuppressTsbJump,
  steerTsbDashVelocity,
  stepTsbGroundedVelocity,
} from './tsbLogic.ts';
import { applyHorizontalCameraDrag } from './combatMath.ts';
import type { FighterId } from '../shared/gameData.ts';

test('TSB M1 chain totals 14% across 4 weighted hits (~1.78s chain, 0.30x walk slow, planted <= 0.15u step)', () => {
  assert.equal(TSB_MAX_HP, 100);
  assert.equal(TSB_M1_WALK_SLOW_MULT, 0.30);
  assert.ok(TSB_M1_MICRO_STEP <= 0.15);
  assert.equal(TSB_WHIFF_BLOCK_LOCKOUT_SEC, 0.22);
  assert.equal(TSB_M1_STEPS.length, 4);
  const totalDmg = TSB_M1_STEPS.reduce((sum, s) => sum + s.damage, 0);
  const totalSec = Number(TSB_M1_STEPS.reduce((sum, s) => sum + s.totalSec, 0).toFixed(2));
  assert.equal(totalDmg, 14);
  assert.equal(totalSec, 1.78);
  assert.equal(TSB_M1_STEPS[0].windupSec, 0.10);
  assert.equal(TSB_M1_STEPS[0].hitstunSec, 0.60);
  assert.equal(TSB_M1_STEPS[1].hitstunSec, 0.60);
  assert.equal(TSB_M1_STEPS[2].hitstunSec, 0.68);
  assert.equal(TSB_M1_STEPS[2].cancelWindow, true);
  assert.equal(TSB_M1_STEPS[3].windupSec, 0.13);
  assert.equal(TSB_M1_STEPS[3].hitstunSec, 0.48);
  assert.equal(TSB_M1_STEPS[3].ragdollSec, 2.0);
  assert.equal(TSB_MINI_UPPERCUT.airHitstunSec, 1.00);
  assert.equal(TSB_DOWNSLAM.rollSec, 0.75);
  assert.equal(TSB_WALL_COMBO.bonusDamage, 12);
  assert.equal(TSB_WALL_COMBO.cooldownSec, 6.0);
  assert.equal(TSB_WALL_COMBO.triggerWindowSec, 0.25);
});

test('Grounded Roblox movement accelerates within 0.04s, snaps on reversal, and stops dead with zero ice drift', () => {
  // Accelerate from rest to target speed (10) within 0.04s (~98%)
  let vel = { vx: 0, vz: 0 };
  vel = stepTsbGroundedVelocity({
    vx: vel.vx,
    vz: vel.vz,
    inputDirX: 1,
    inputDirZ: 0,
    hasInput: true,
    grounded: true,
    targetSpeed: 10,
    dt: 0.04,
  });
  assert.ok(vel.vx >= 9.6, `Expected >= 9.6 in 0.04s, got ${vel.vx}`);

  // Reversing A -> D immediately flips without sliding backward
  const reversed = stepTsbGroundedVelocity({
    vx: 10,
    vz: 0,
    inputDirX: -1,
    inputDirZ: 0,
    hasInput: true,
    grounded: true,
    targetSpeed: 10,
    dt: 1 / 60,
  });
  assert.ok(reversed.vx < 0, 'Reversal must immediately move into new negative X direction');

  // Releasing input stops dead cleanly within a couple frames
  let stopped = { vx: 10, vz: 0 };
  for (let i = 0; i < 6; i++) {
    stopped = stepTsbGroundedVelocity({
      vx: stopped.vx,
      vz: stopped.vz,
      inputDirX: 0,
      inputDirZ: 0,
      hasInput: false,
      grounded: true,
      targetSpeed: 10,
      dt: 1 / 60,
    });
  }
  assert.equal(stopped.vx, 0);
  assert.equal(stopped.vz, 0);
});

test('Camera horizontal basis vectors enforce strict right-hand screen-right (+camRight) math', () => {
  // Looking along -Z (yaw = PI), screen-right is +X
  const bPi = computeTsbCameraBasis(Math.PI);
  assert.ok(Math.abs(bPi.fwdZ + 1) < 1e-6);
  assert.ok(Math.abs(bPi.rightX - 1) < 1e-6);
  assert.ok(Math.abs(bPi.rightZ) < 1e-6);

  // Looking along +Z (yaw = 0), screen-right is -X
  const b0 = computeTsbCameraBasis(0);
  assert.ok(Math.abs(b0.fwdZ - 1) < 1e-6);
  assert.ok(Math.abs(b0.rightX + 1) < 1e-6);

  // Looking along +X (yaw = PI/2), screen-right is +Z
  const bHalf = computeTsbCameraBasis(Math.PI * 0.5);
  assert.ok(Math.abs(bHalf.fwdX - 1) < 1e-6);
  assert.ok(Math.abs(bHalf.rightZ - 1) < 1e-6);
});

test('Side Dash distance scales down proportionally with HP%', () => {
  const fullHpDist = computeTsbSideDashDistance(100, 100);
  const halfHpDist = computeTsbSideDashDistance(50, 100);
  const lowHpDist = computeTsbSideDashDistance(10, 100);
  assert.ok(fullHpDist > halfHpDist);
  assert.ok(halfHpDist > lowHpDist);
  assert.equal(TSB_DASH_CONFIG.frontBackCooldownSec, 5.0);
  assert.equal(TSB_DASH_CONFIG.sideCooldownSec, 2.0);
  assert.equal(TSB_DASH_CONFIG.evasiveCooldownSec, 18.0);
  assert.equal(TSB_DASH_CONFIG.frontDurationSec, 0.32);
  assert.equal(TSB_DASH_CONFIG.frontSpeed, 28.0);
  assert.equal(TSB_DASH_CONFIG.sideBaseSpeed, 28.0);
  assert.equal(TSB_DASH_CONFIG.sideMinSpeed, 12.0);
});

test('Directional dash detection maps W/S/A/D cleanly and prioritizes A/D lateral dashes over W/S diagonals', () => {
  assert.equal(resolveTsbDashDirection(0, -1), 'front');
  assert.equal(resolveTsbDashDirection(0, 0), 'front');
  assert.equal(resolveTsbDashDirection(0, 1), 'back');
  assert.equal(resolveTsbDashDirection(-1, 0), 'left');
  assert.equal(resolveTsbDashDirection(1, 0), 'right');
  // Diagonals W+A, W+D, S+A, S+D must ALWAYS resolve to left/right
  assert.equal(resolveTsbDashDirection(-0.707, -0.707), 'left');
  assert.equal(resolveTsbDashDirection(0.707, -0.707), 'right');
  assert.equal(resolveTsbDashDirectionFromCameraIntent(1, -1), 'left');
  assert.equal(resolveTsbDashDirectionFromCameraIntent(1, 1), 'right');
  assert.equal(resolveTsbDashDirectionFromCameraIntent(-1, 1), 'right');
  assert.equal(resolveTsbDashDirectionFromCameraIntent(-0.4, 0.4), 'right');
  assert.equal(resolveTsbDashDirectionFromCameraIntent(-1, 0), 'back');
  assert.equal(resolveTsbDashDirectionFromCameraIntent(-0.4, 0), 'front');
  assert.equal(resolveTsbDashDirectionFromCameraIntent(1, 0), 'front');
});

test('Forward OBB Hitbox strictly bounds honest reach (0.0..2.8), lateral (±1.0), and height (0..3.0)', () => {
  assert.deepEqual(TSB_M1_OBB, { minFwd: 0.0, maxFwd: 2.8, halfW: 1.0, minH: 0.0, maxH: 3.0 });
  // Target directly ahead within honest range
  assert.equal(
    isTargetInsideForwardObb({
      attackerX: 0,
      attackerGroundY: 0,
      attackerZ: 0,
      attackerRotY: 0,
      targetX: 0.8,
      targetY: 1.0,
      targetZ: 2.5,
    }),
    true
  );
  // Target outside honest forward range (3.2u should whiff)
  assert.equal(
    isTargetInsideForwardObb({
      attackerX: 0,
      attackerGroundY: 0,
      attackerZ: 0,
      attackerRotY: 0,
      targetX: 0,
      targetY: 0,
      targetZ: 3.2,
    }),
    false
  );
  // Target outside lateral half-width (±1.0)
  assert.equal(
    isTargetInsideForwardObb({
      attackerX: 0,
      attackerGroundY: 0,
      attackerZ: 0,
      attackerRotY: 0,
      targetX: 1.25,
      targetY: 0,
      targetZ: 1.8,
    }),
    false
  );
  // Target behind torso center (0.0)
  assert.equal(
    isTargetInsideForwardObb({
      attackerX: 0,
      attackerGroundY: 0,
      attackerZ: 0,
      attackerRotY: 0,
      targetX: 0,
      targetY: 0,
      targetZ: -0.25,
    }),
    false
  );
});

test('Frontal 120° Block, Guard-Break, Perfect Block (0.18s) -> Crit (10%) -> Black Flash (24%)', () => {
  assert.equal(isWithinFrontalBlockCone(0, 0, 0, 0, 4), true);
  assert.equal(isWithinFrontalBlockCone(0, 0, 0, 1.5, 4), true);
  assert.equal(isWithinFrontalBlockCone(0, 0, 0, 0, -4), false);

  assert.equal(
    resolveTsbBlockOutcome({
      defenderBlocking: true,
      defenderX: 0,
      defenderZ: 0,
      defenderRotY: 0,
      attackerX: 0,
      attackerZ: 3,
      unblockable: false,
      isM1OrDash: true,
      blockStartedAtSec: 10.0,
      nowSec: 10.15,
    }),
    'perfect_block'
  );

  assert.equal(
    resolveTsbBlockOutcome({
      defenderBlocking: true,
      defenderX: 0,
      defenderZ: 0,
      defenderRotY: 0,
      attackerX: 0,
      attackerZ: 3,
      unblockable: false,
      isM1OrDash: true,
      blockStartedAtSec: 10.0,
      nowSec: 10.30,
    }),
    'blocked'
  );

  assert.equal(
    resolveTsbBlockOutcome({
      defenderBlocking: true,
      defenderX: 0,
      defenderZ: 0,
      defenderRotY: 0,
      attackerX: 0,
      attackerZ: -3,
      unblockable: false,
      isM1OrDash: true,
      blockStartedAtSec: 10.0,
      nowSec: 10.10,
    }),
    'guard_broken_backstab'
  );

  assert.equal(
    resolveTsbBlockOutcome({
      defenderBlocking: true,
      defenderX: 0,
      defenderZ: 0,
      defenderRotY: 0,
      attackerX: 0,
      attackerZ: 3,
      unblockable: true,
      isM1OrDash: false,
      blockStartedAtSec: 10.0,
      nowSec: 10.10,
    }),
    'guard_broken_skill'
  );

  const critHit = resolveEmpoweredM1Tier({
    baseDamage: 3,
    critReady: true,
    blackFlashReady: false,
    isM1OrUppercutOrDownslam: true,
  });
  assert.equal(critHit.tier, 'crit');
  assert.equal(critHit.damage, TSB_CRIT_M1_DAMAGE);
  assert.equal(critHit.consumedCrit, true);

  const bfHit = resolveEmpoweredM1Tier({
    baseDamage: 4,
    critReady: false,
    blackFlashReady: true,
    isM1OrUppercutOrDownslam: true,
  });
  assert.equal(bfHit.tier, 'black_flash');
  assert.equal(bfHit.damage, TSB_BLACK_FLASH_DAMAGE);
  assert.equal(bfHit.consumedBlackFlash, true);
});

test('Strictly ONLY JM and Khen have counters on Skill 4; Prime, Marjohn, Damen have NO counters', () => {
  const roster: FighterId[] = ['prime', 'jm', 'khen', 'marjohn', 'damen'];
  for (const id of roster) {
    const kit = TSB_CHARACTER_KITS[id];
    assert.equal(kit.length, 4, `${id} must have 4 base skills`);
    for (let s = 1; s <= 4; s++) {
      const skill = getTsbSkillSpec(id, s as 1 | 2 | 3 | 4);
      assert.equal(skill.slot, s);
      if ((id === 'jm' || id === 'khen') && s === 4) {
        assert.equal(skill.isCounter, true, `${id} slot 4 must be a counter`);
      } else {
        assert.equal(skill.isCounter, false, `${id} slot ${s} must NOT be a counter`);
      }
    }
  }
});

test('Camera pitch (-12..+65 deg), zoom clamps, terrain/wall pull-in, wall combo, and side-dash counter placement', () => {
  assert.equal(clampTsbCameraPitch(-1), TSB_CAMERA_CONFIG.minPitchRad);
  assert.equal(clampTsbCameraPitch(3), TSB_CAMERA_CONFIG.maxPitchRad);
  assert.equal(clampTsbCameraZoom(1), TSB_CAMERA_CONFIG.minZoom);
  assert.equal(clampTsbCameraZoom(50), TSB_CAMERA_CONFIG.maxZoom);

  // Looking sharply below ground triggers floor pull-in (< 1.0)
  const floorPull = computeTsbTerrainCameraPullIn(
    0,
    2.4,
    0,
    0,
    -1.2,
    10,
    TSB_ARENA_OBSTACLES,
    () => 0
  );
  assert.ok(floorPull < 1.0);

  const wallRes = findNearestWallForCombo(0, 0.2, -21.0, TSB_ARENA_OBSTACLES, 62.0);
  assert.equal(wallRes.hitWall, true);
  assert.ok(wallRes.obstacle);

  const counterPos = computeSideDashCounterPosition(5, 5, 0, 62.0);
  assert.ok(counterPos.z < 5);
});

test('360-degree camera-world wishDir stays omnidirectional regardless of camera yaw or Shift-Lock', () => {
  // Yaw = PI (-Z forward, +X right)
  const bPi = computeTsbCameraBasis(Math.PI);
  const wBack = computeTsbCameraWorldWishDir(bPi.fwdX, bPi.fwdZ, bPi.rightX, bPi.rightZ, -1, 0);
  assert.ok(wBack.z > 0.99 && Math.abs(wBack.x) < 1e-6);

  const wLeft = computeTsbCameraWorldWishDir(bPi.fwdX, bPi.fwdZ, bPi.rightX, bPi.rightZ, 0, -1);
  assert.ok(wLeft.x < -0.99 && Math.abs(wLeft.z) < 1e-6);

  // Rotate camera 90° to Yaw = PI/2 (+X forward, +Z right): holding Forward moves +X, Right moves +Z
  const bHalf = computeTsbCameraBasis(Math.PI * 0.5);
  const wFwdRot = computeTsbCameraWorldWishDir(bHalf.fwdX, bHalf.fwdZ, bHalf.rightX, bHalf.rightZ, 1, 0);
  assert.ok(wFwdRot.x > 0.99 && Math.abs(wFwdRot.z) < 1e-6);

  const wDiag = computeTsbCameraWorldWishDir(bHalf.fwdX, bHalf.fwdZ, bHalf.rightX, bHalf.rightZ, 1, 1);
  assert.ok(Math.abs(wDiag.mag - 1) < 1e-6);
  assert.ok(wDiag.x > 0.7 && wDiag.z > 0.7);
});

test('TSB advanced movement tech helpers: dash curving, cartwheel branch, jump-cancel hop, momentum cancel, and front dash damage', () => {
  // Smooth C/L-dash curving rotates initial direction toward updated camera vector
  const curved = steerTsbDashVelocity({
    currentDirX: 1,
    currentDirZ: 0,
    targetDirX: 0,
    targetDirZ: 1,
    speed: 20,
    dt: 0.05,
  });
  assert.ok(curved.dirZ > 0.45 && curved.dirX > 0.45);
  assert.ok(Math.abs(Math.hypot(curved.vx, curved.vz) - 20) < 1e-5);

  // Mid-dash cartwheel branch applies to front dashes only
  assert.equal(canBranchFrontDashToCartwheel('dash', 'front', 'front_cartwheel_punch'), true);
  assert.equal(canBranchFrontDashToCartwheel('dash', 'front', 'front_pure_cartwheel'), true);
  assert.equal(canBranchFrontDashToCartwheel('dash', 'left', 'side_left'), false);

  // Jump-Cancel Momentum Hop applies in final 0.10s of Side Dash or Cartwheel
  assert.equal(canTriggerTsbJumpCancelHop('dash', 'side_right', 0.08), true);
  assert.equal(canTriggerTsbJumpCancelHop('dash', 'back_roll', 0.10), true);
  assert.equal(canTriggerTsbJumpCancelHop('dash', 'side_right', 0.20), false);
  assert.equal(canTriggerTsbJumpCancelHop('dash', 'front_cartwheel_punch', 0.05), false);

  // Dash-to-Skill Momentum Cancel preserves dash momentum blended into skill direction
  const mom = resolveTsbDashMomentumCancel(1, 0, 20, 0, 1);
  assert.ok(mom.vx > 0 && mom.vz > 0);
  assert.ok(Math.hypot(mom.vx, mom.vz) >= 12.5);

  // Point-blank (<=3.1m) vs standard Front Dash punch damage (5.3% vs 4%)
  assert.equal(computeTsbFrontDashDamage(2.4), 5.3);
  assert.equal(computeTsbFrontDashDamage(4.0), 4);
  assert.equal(TSB_DASH_CONFIG.frontBlockedRecoilSec, 0.45);
});

test('Horizontal orbit drag turns camera toward +camRight on rightward swipe and keeps 360° move speed equal', () => {
  const initialYaw = Math.PI; // looking -Z, screen-right is +X
  const baseBasis = computeTsbCameraBasis(initialYaw);
  const swipeRightDeltaYaw = 80 * 0.007; // positive dx -> positive deltaYaw
  const nextYaw = applyHorizontalCameraDrag(initialYaw, swipeRightDeltaYaw, 1.0);
  const nextBasis = computeTsbCameraBasis(nextYaw);
  const dotRight = nextBasis.fwdX * baseBasis.rightX + nextBasis.fwdZ * baseBasis.rightZ;
  assert.ok(dotRight > 0.3, `Rightward orbit drag must turn camForward toward +camRight, got dot=${dotRight}`);

  // Leftward swipe turns camForward toward -camRight
  const swipeLeftYaw = applyHorizontalCameraDrag(initialYaw, -80 * 0.007, 1.0);
  const leftBasis = computeTsbCameraBasis(swipeLeftYaw);
  const dotLeft = leftBasis.fwdX * baseBasis.rightX + leftBasis.fwdZ * baseBasis.rightZ;
  assert.ok(dotLeft < -0.3, `Leftward orbit drag must turn camForward toward -camRight, got dot=${dotLeft}`);

  // Equal full run speed across forward, back, left, right, and sub-maximal back/side edge pulls
  assert.equal(TSB_BASE_MOVE_SPEED, 10.6);
  const stopInput = resolveTsbMoveInputVector(0.02, -0.02);
  assert.equal(stopInput.hasInput, false);
  const partialBack = resolveTsbMoveInputVector(0, 0.45);
  assert.equal(partialBack.hasInput, true);
  assert.equal(partialBack.speedScale, 1.0);
  const partialLeft = resolveTsbMoveInputVector(-0.35, 0);
  assert.equal(partialLeft.hasInput, true);
  assert.equal(partialLeft.speedScale, 1.0);
  const fullFwd = resolveTsbMoveInputVector(0, -1);
  assert.equal(fullFwd.speedScale, 1.0);

  // Shift-Lock applies 0.85x backpedal speed when moving backward, 1.0x for forward/strafe & Free Orbit
  assert.equal(TSB_BACKPEDAL_SPEED_MULT, 0.85);
  assert.equal(resolveTsbDirectionalSpeedMult(true, Math.PI, 0, -1), 1.0);  // Shift-Lock forward (-Z)
  assert.equal(resolveTsbDirectionalSpeedMult(true, Math.PI, 1, 0), 1.0);   // Shift-Lock strafe (+X)
  assert.equal(resolveTsbDirectionalSpeedMult(true, Math.PI, 0, 1), 0.85);  // Shift-Lock backpedal (+Z)
  assert.equal(resolveTsbDirectionalSpeedMult(false, Math.PI, 0, 1), 1.0);  // Free-Orbit moving toward cam
});

test('Jump-Hold Suppression prevents bunny-hops mid-M1 (steps 1..2) while allowing Downslam Jump after Hit 3 recovery', () => {
  assert.equal(shouldSuppressTsbJump({ actionState: 'attack', isM1Swinging: true, comboStep: 1, timeSinceLastM1Sec: 0.1 }), true);
  assert.equal(shouldSuppressTsbJump({ actionState: 'idle', isM1Swinging: false, comboStep: 1, timeSinceLastM1Sec: 0.45 }), true);
  assert.equal(shouldSuppressTsbJump({ actionState: 'idle', isM1Swinging: false, comboStep: 2, timeSinceLastM1Sec: 0.50 }), true);
  // After Hit 3 completes recovery, pressing Jump cleanly leaves ground for Downslam
  assert.equal(shouldSuppressTsbJump({ actionState: 'idle', isM1Swinging: false, comboStep: 3, timeSinceLastM1Sec: 0.42 }), false);
  // Active Hit 3 swing is still suppressed until swing finishes
  assert.equal(shouldSuppressTsbJump({ actionState: 'attack', isM1Swinging: true, comboStep: 3, timeSinceLastM1Sec: 0.1 }), true);
  // Outside chain window or neutral idle is not suppressed
  assert.equal(shouldSuppressTsbJump({ actionState: 'idle', isM1Swinging: false, comboStep: 1, timeSinceLastM1Sec: 1.2 }), false);
  assert.equal(shouldSuppressTsbJump({ actionState: 'idle', isM1Swinging: false, comboStep: 0, timeSinceLastM1Sec: 0 }), false);
});

test('isTsbHoldSlot flags ONLY Prime 2, Khen 1, and Damen 3 while leaving all other slots zero-delay', () => {
  const roster: FighterId[] = ['prime', 'jm', 'khen', 'marjohn', 'damen'];
  const expectedHold = new Set(['prime:2', 'khen:1', 'damen:3']);
  for (const id of roster) {
    for (const slot of [1, 2, 3, 4] as const) {
      assert.equal(
        isTsbHoldSlot(id, slot),
        expectedHold.has(`${id}:${slot}`),
        `Unexpected isTsbHoldSlot for ${id}:${slot}`
      );
    }
  }
  assert.equal(getTsbSkillSpec('jm', 1).supportsHoldBack, true);
  assert.equal(getTsbSkillSpec('prime', 3).supportsAir, true);
  assert.equal(getTsbSkillSpec('jm', 2).supportsAir, true);
  assert.equal(getTsbSkillSpec('khen', 2).supportsAir, true);
  assert.equal(getTsbSkillSpec('marjohn', 1).supportsAir, true);
});

test('TSB Arena includes MID Fountain, N/S Leaderboards, W/E Tunnels, and destructible trees/bushes', () => {
  const ids = new Set(TSB_ARENA_OBSTACLES.map((o) => o.id));
  assert.ok(ids.has('tsb-fountain'));
  assert.ok(ids.has('tsb-lb-alltime'));
  assert.ok(ids.has('tsb-lb-monthly'));
  assert.ok(ids.has('tsb-tunnel-w-n'));
  assert.ok(ids.has('tsb-tunnel-e-n'));
  assert.ok(ids.has('tsb-pil-practice'));
  const trees = TSB_ARENA_OBSTACLES.filter((o) => o.variant === 'tree' && o.destructible);
  const bushes = TSB_ARENA_OBSTACLES.filter((o) => o.variant === 'bush' && o.destructible);
  assert.ok(trees.length >= 10);
  assert.ok(bushes.length >= 2);
});



