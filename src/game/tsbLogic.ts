import {
  MAP_OBSTACLES,
  type FighterId,
  type MapObstacle,
  type TsbDummyMode,
  type TsbSkillSpec,
} from '../shared/gameData.ts';

export const TSB_ROOM_CODE = 'TSB1';
export const TSB_MAX_HP = 100;
export const TSB_RESPAWN_DELAY_SEC = 3.0;
export const TSB_KILL_COIN_REWARD = 25;

// Grounded Roblox Movement & M1 Slowdown Constants (TSB mode only)
export const TSB_BASE_MOVE_SPEED = 10.6;
export const TSB_GROUND_ACCEL_DAMPING = 95; // Reaches ~98% target speed in <= 0.04s (2 frames)
export const TSB_GROUND_STOP_DAMPING = 45;  // Snaps cleanly to zero with zero ice-skating drift
export const TSB_GROUND_STOP_EPS = 0.15;
export const TSB_M1_WALK_SLOW_MULT = 0.30;
export const TSB_M1_MICRO_STEP = 0.12;
export const TSB_BACKPEDAL_SPEED_MULT = 0.85;
export const TSB_M1_HIT_STOP_SEC = 0.035;
export const TSB_M1_PRE_BUFFER_SEC = 0.12;
export const TSB_WHIFF_BLOCK_LOCKOUT_SEC = 0.22;
export const TSB_M1_CHAIN_WINDOW_SEC = 0.95;

// Honest Forward OBB Hitbox Envelope for M1s (relative to attacker facing yaw & torso/ground)
export const TSB_M1_OBB = {
  minFwd: 0.0,
  maxFwd: 2.8,
  halfW: 1.0,
  minH: 0.0,
  maxH: 3.0,
} as const;

// Weighted M1 4-Hit Chain (~1.78-1.80s total chain, deliberate windup -> active -> follow-through)
export const TSB_M1_STEPS: ReadonlyArray<{
  step: 1 | 2 | 3 | 4;
  damage: number;
  windupSec: number;
  activeSec: number;
  followThroughSec: number;
  totalSec: number;
  hitstunSec: number;
  ragdollSec: number;
  knockback: number;
  cancelWindow: boolean;
}> = [
  {
    step: 1,
    damage: 3,
    windupSec: 0.10,
    activeSec: 0.10,
    followThroughSec: 0.18,
    totalSec: 0.38,
    hitstunSec: 0.60,
    ragdollSec: 0,
    knockback: 1.2,
    cancelWindow: false,
  },
  {
    step: 2,
    damage: 3,
    windupSec: 0.10,
    activeSec: 0.10,
    followThroughSec: 0.18,
    totalSec: 0.38,
    hitstunSec: 0.60,
    ragdollSec: 0,
    knockback: 1.4,
    cancelWindow: false,
  },
  {
    step: 3,
    damage: 4,
    windupSec: 0.11,
    activeSec: 0.10,
    followThroughSec: 0.19,
    totalSec: 0.40,
    hitstunSec: 0.68,
    ragdollSec: 0,
    knockback: 1.8,
    cancelWindow: true,
  },
  {
    step: 4,
    damage: 4,
    windupSec: 0.13,
    activeSec: 0.11,
    followThroughSec: 0.38,
    totalSec: 0.62,
    hitstunSec: 0.48,
    ragdollSec: 2.0,
    knockback: 13.8,
    cancelWindow: false,
  },
];

export const TSB_MINI_UPPERCUT = {
  damage: 4,
  airHitstunSec: 1.00,
  launchYVel: 10.6,
  knockback: 1.8,
} as const;

export const TSB_DOWNSLAM = {
  damage: 4,
  rollSec: 0.75,
  slamYVel: -17.5,
  knockback: 3.4,
} as const;

export const TSB_WALL_COMBO = {
  bonusDamage: 12,
  cooldownSec: 6.0,
  triggerWindowSec: 0.25,
  wallCheckRange: 2.25,
  obstacleDamage: 45,
} as const;

// 3 Directional Dashes: Grounded Superman Front Dash (default) + Cartwheel variants, 2-Stage Back Roll, Constant-Velocity Side Dash
export const TSB_DASH_CONFIG = {
  frontBackCooldownSec: 5.0,
  sideCooldownSec: 2.0,
  evasiveCooldownSec: 18.0,
  frontDurationSec: 0.32,
  frontPureCartwheelDurationSec: 0.50,
  frontSpeed: 28.0,
  frontPureCartwheelSpeed: 21.0,
  frontDamage: 4,
  frontPointBlankDamage: 5.3,
  frontPointBlankDist: 3.1,
  frontEndReach: 2.95,
  frontBlockedRecoilSec: 0.45,
  backDurationSec: 0.48,
  backStageSplitSec: 0.24,
  backSpeedStage1: 19.5,
  backSpeedStage2: 19.5,
  sideDurationSec: 0.28,
  sideBaseSpeed: 28.0,
  sideMinSpeed: 12.0,
  evasiveDurationSec: 0.34,
  evasiveSpeed: 20.0,
  evasiveIframeSec: 0.38,
  cartwheelEvadeDurationSec: 0.28,
  cartwheelEvadeSpeed: 21.0,
  jumpCancelWindowSec: 0.10,
  jumpHopYVel: 10.8,
  dashCurveRate: 16.0,
  skillCancelMomentumSec: 0.16,
  postGetupGraceSec: 0.50,
} as const;

export const TSB_CAMERA_CONFIG = {
  pivotY: 2.4,
  followDamp: 24,
  angleDamp: 28,
  shoulderOffsetX: 0.9,
  minPitchRad: -0.20944, // -12 degrees
  maxPitchRad: 1.13446,  // +65 degrees
  minZoom: 5.5,
  maxZoom: 22.0,
} as const;

// Block / Perfect Block / Black Flash Constants
export const TSB_BLOCK_CONE_DEG = 120;
export const TSB_BLOCK_CONE_COS = 0.5; // cos(60deg) => 120-degree frontal arc
export const TSB_BLOCK_WALK_SPEED_MULT = 0.60; // -40% movement speed while blocking
export const TSB_GUARD_BREAK_STUN_SEC = 0.60;
export const TSB_PERFECT_BLOCK_WINDOW_SEC = 0.18;
export const TSB_CRIT_M1_DAMAGE = 10;
export const TSB_BLACK_FLASH_CHAIN_WINDOW_SEC = 4.0;
export const TSB_BLACK_FLASH_DAMAGE = 24;
export const TSB_BLACK_FLASH_HIT_STOP_MS = 190;

// Concrete Debris Constants
export const TSB_DEBRIS_CONFIG = {
  pickupRadius: 2.4,
  throwDamage: 7,
  throwRange: 19.0,
  throwSpeed: 32.0,
  throwHitstunSec: 0.42,
  respawnSec: 10.0,
} as const;

// Training Dummy Practice Corner Coordinates (Sector A in front of tsb-pil-practice at x=-24.5, z=-31.5)
export const TSB_DUMMY_SPAWNS: ReadonlyArray<{
  id: string;
  name: string;
  x: number;
  z: number;
  rotY: number;
  fighterId: FighterId;
}> = [
  { id: 'tsb-dummy-1', name: 'Practice Dummy A', x: -26.8, z: -26.2, rotY: Math.PI * 0.22, fighterId: 'prime' },
  { id: 'tsb-dummy-2', name: 'Practice Dummy B', x: -21.5, z: -26.5, rotY: Math.PI * 0.18, fighterId: 'jm' },
];

export const TSB_DEBRIS_SPAWNS: ReadonlyArray<{ id: string; x: number; z: number }> = [
  { id: 'debris-1', x: -11.0, z: 5.5 },
  { id: 'debris-2', x: 11.0, z: -5.5 },
  { id: 'debris-3', x: -16.0, z: -11.0 },
  { id: 'debris-4', x: 16.5, z: 12.5 },
  { id: 'debris-5', x: 5.5, z: 17.5 },
  { id: 'debris-6', x: -5.5, z: -17.5 },
];

export const TSB_PLAYER_SPAWNS: ReadonlyArray<{ x: number; z: number; rotY: number }> = [
  { x: -7.5, z: 0, rotY: Math.PI / 2 },
  { x: 7.5, z: 0, rotY: -Math.PI / 2 },
  { x: 0, z: 16.5, rotY: Math.PI },
  { x: 0, z: -16.5, rotY: 0 },
  { x: 14.5, z: 13.5, rotY: -Math.PI * 0.75 },
  { x: -14.5, z: 13.5, rotY: Math.PI * 0.75 },
  { x: 14.5, z: -13.5, rotY: -Math.PI * 0.25 },
  { x: -14.5, z: -13.5, rotY: Math.PI * 0.25 },
];

export const TSB_AI_SPAWNS: ReadonlyArray<{ x: number; z: number; rotY: number; fighterId: FighterId; name: string }> = [
  { x: 13.5, z: -5.5, rotY: -Math.PI * 0.65, fighterId: 'jm', name: 'TSB Bot · JM' },
  { x: -13.5, z: 5.5, rotY: Math.PI * 0.35, fighterId: 'khen', name: 'TSB Bot · Khen' },
  { x: 12.5, z: 15.5, rotY: Math.PI * 0.85, fighterId: 'marjohn', name: 'TSB Bot · Marjohn' },
  { x: 22.5, z: -14.5, rotY: -Math.PI * 0.30, fighterId: 'damen', name: 'TSB Bot · Damen' },
];

// Dedicated TSB Arena Obstacles synced with MAP_OBSTACLES.tsb_arena (fountain, N/S leaderboards, tunnels, cliff rim, 6 park sectors)
export const TSB_ARENA_OBSTACLES: MapObstacle[] = MAP_OBSTACLES.tsb_arena;

// 4-Skill Base Kits for TSB Battlegrounds Mode (No Awakening/Ultimates/Domains).
// STRICT RULE: ONLY JM (Skill 4) and Khen (Skill 4) have Counters. Prime, Marjohn, and Damen have NO Counters.
export const TSB_CHARACTER_KITS: Record<
  FighterId,
  [TsbSkillSpec, TsbSkillSpec, TsbSkillSpec, TsbSkillSpec]
> = {
  prime: [
    {
      slot: 1,
      name: 'Seismic Shove',
      shortDesc: 'Blockable heavy shoulder shove that staggers enemies forward for M1 combo extension.',
      cooldown: 12,
      damage: 12,
      windup: 0.14,
      duration: 0.38,
      range: 4.4,
      knockback: 2.4,
      hitstunSec: 0.65,
      unblockable: false,
      hitsGrounded: false,
      isCounter: false,
      isExtender: true,
      kind: 'melee_extender',
    },
    {
      slot: 2,
      name: 'Consecutive Magma Punches',
      shortDesc: 'Tap: flaming punch barrage. Hold (0.22s): Magma Uppercut finisher launching targets high.',
      cooldown: 15,
      damage: 16,
      windup: 0.16,
      duration: 0.62,
      range: 4.2,
      knockback: 7.5,
      hitstunSec: 0.55,
      unblockable: false,
      hitsGrounded: false,
      isCounter: false,
      isExtender: false,
      supportsHold: true,
      kind: 'barrage',
    },
    {
      slot: 3,
      name: 'Tectonic Slam',
      shortDesc: 'Grounded shockwave smash (hits downed). Airborne: Meteor Dive Slam with crater bounce.',
      cooldown: 14,
      damage: 14,
      windup: 0.24,
      duration: 0.52,
      range: 4.8,
      knockback: 8.8,
      hitstunSec: 0.45,
      ragdollSec: 1.5,
      unblockable: false,
      hitsGrounded: true,
      isCounter: false,
      isExtender: false,
      supportsAir: true,
      kind: 'aoe_slam',
    },
    {
      slot: 4,
      name: 'Crimson Normal Punch',
      shortDesc: 'UNBLOCKABLE Guard-Break heavy windup punch sending foes flying backward into walls.',
      cooldown: 18,
      damage: 22,
      windup: 0.40,
      duration: 0.72,
      range: 4.8,
      knockback: 18.0,
      hitstunSec: 0.40,
      ragdollSec: 2.0,
      unblockable: true,
      hitsGrounded: false,
      isCounter: false,
      isExtender: false,
      kind: 'heavy_launch',
    },
  ],
  jm: [
    {
      slot: 1,
      name: 'Flash-Step Barrage',
      shortDesc: 'Forward dashing flurry (extender). Hold S: Backstep Whirlwind Kick spacing pop-up.',
      cooldown: 13,
      damage: 13,
      windup: 0.12,
      duration: 0.48,
      range: 6.2,
      knockback: 1.8,
      hitstunSec: 0.68,
      unblockable: false,
      hitsGrounded: false,
      isCounter: false,
      isExtender: true,
      supportsHoldBack: true,
      kind: 'melee_extender',
    },
    {
      slot: 2,
      name: 'Rising Dragon Whirlwind',
      shortDesc: 'Grounded soaring launch kick. Airborne: Sky Dragon Dive Kick slamming foes into ground bounce.',
      cooldown: 14,
      damage: 14,
      windup: 0.18,
      duration: 0.56,
      range: 4.2,
      knockback: 4.5,
      hitstunSec: 0.80,
      unblockable: false,
      hitsGrounded: false,
      isCounter: false,
      isExtender: false,
      supportsAir: true,
      kind: 'launcher',
    },
    {
      slot: 3,
      name: 'Instant Palm Grasp',
      shortDesc: 'UNBLOCKABLE close-range palm grab that catches standing or airborne targets and slams.',
      cooldown: 15,
      damage: 12,
      windup: 0.18,
      duration: 0.54,
      range: 4.0,
      knockback: 9.5,
      hitstunSec: 0.40,
      ragdollSec: 1.7,
      unblockable: true,
      hitsGrounded: false,
      isCounter: false,
      isExtender: false,
      kind: 'grab',
    },
    {
      slot: 4,
      name: 'Dragon Counter',
      shortDesc: '0.55s golden parry stance. Countering blinks behind & slams for knockdown (0.45s whiff vuln).',
      cooldown: 16,
      damage: 16,
      windup: 0.0,
      duration: 0.55,
      range: 6.5,
      knockback: 10.0,
      hitstunSec: 0.50,
      ragdollSec: 1.8,
      unblockable: true,
      hitsGrounded: false,
      isCounter: true,
      isExtender: false,
      counterWindowSec: 0.55,
      whiffVulnSec: 0.45,
      kind: 'counter',
    },
  ],
  khen: [
    {
      slot: 1,
      name: 'Phantom Flashstrike',
      shortDesc: 'Tap: blink-behind slash extender. Hold (0.22s): Twin Shadow Surge multi-cut dash.',
      cooldown: 12,
      damage: 12,
      windup: 0.14,
      duration: 0.42,
      range: 6.8,
      knockback: 1.4,
      hitstunSec: 0.65,
      unblockable: false,
      hitsGrounded: false,
      isCounter: false,
      isExtender: true,
      supportsHold: true,
      kind: 'blink_slash',
    },
    {
      slot: 2,
      name: 'Shadow Shuriken Volley',
      shortDesc: 'Fires 3 shadow blades (hits downed). Airborne: 5-blade Aerial Rain downward spread.',
      cooldown: 13,
      damage: 11,
      windup: 0.14,
      duration: 0.40,
      range: 14.5,
      knockback: 7.5,
      hitstunSec: 0.44,
      unblockable: false,
      hitsGrounded: true,
      isCounter: false,
      isExtender: false,
      supportsAir: true,
      kind: 'projectile_volley',
    },
    {
      slot: 3,
      name: 'Abyssal Scatter',
      shortDesc: 'Wide sweeping void blade arc that hits grounded/downed targets cleanly and pins near walls.',
      cooldown: 16,
      damage: 15,
      windup: 0.22,
      duration: 0.52,
      range: 5.0,
      knockback: 9.2,
      hitstunSec: 0.45,
      ragdollSec: 1.5,
      unblockable: false,
      hitsGrounded: true,
      isCounter: false,
      isExtender: false,
      kind: 'aoe_slam',
    },
    {
      slot: 4,
      name: 'Split-Second Shadow Counter',
      shortDesc: '0.50s counter stance. Triggering blinks behind attacker for a rapid 3-cut stagger.',
      cooldown: 17,
      damage: 15,
      windup: 0.0,
      duration: 0.50,
      range: 6.5,
      knockback: 5.5,
      hitstunSec: 0.85,
      unblockable: true,
      hitsGrounded: false,
      isCounter: true,
      isExtender: true,
      counterWindowSec: 0.50,
      whiffVulnSec: 0.45,
      kind: 'counter',
    },
  ],
  marjohn: [
    {
      slot: 1,
      name: 'Gale Pull',
      shortDesc: 'Air-lasso pulling foes into M1 range. Airborne: Cyclone Sky-Drop slam.',
      cooldown: 13,
      damage: 10,
      windup: 0.16,
      duration: 0.44,
      range: 11.5,
      knockback: -8.5,
      hitstunSec: 0.65,
      unblockable: false,
      hitsGrounded: false,
      isCounter: false,
      isExtender: true,
      supportsAir: true,
      kind: 'pull',
    },
    {
      slot: 2,
      name: 'Twin Cyclone Blades',
      shortDesc: 'Blockable dual-hit spinning wind volley keeping targets stun-locked in front of Marjohn.',
      cooldown: 12,
      damage: 13,
      windup: 0.15,
      duration: 0.48,
      range: 7.5,
      knockback: 2.2,
      hitstunSec: 0.62,
      unblockable: false,
      hitsGrounded: false,
      isCounter: false,
      isExtender: true,
      kind: 'barrage',
    },
    {
      slot: 3,
      name: 'Tempest Crush',
      shortDesc: 'UNBLOCKABLE radial wind implosion hitting grounded foes and popping them into the air.',
      cooldown: 16,
      damage: 15,
      windup: 0.28,
      duration: 0.56,
      range: 4.8,
      knockback: 3.5,
      hitstunSec: 0.80,
      unblockable: true,
      hitsGrounded: true,
      isCounter: false,
      isExtender: false,
      kind: 'launcher',
    },
    {
      slot: 4,
      name: 'Skyfall Gale Drop',
      shortDesc: 'Blockable soaring spiral lift carrying the victim upward before slamming them to the ground.',
      cooldown: 17,
      damage: 17,
      windup: 0.20,
      duration: 0.68,
      range: 4.6,
      knockback: 9.0,
      hitstunSec: 0.45,
      ragdollSec: 1.8,
      unblockable: false,
      hitsGrounded: false,
      isCounter: false,
      isExtender: false,
      kind: 'aoe_slam',
    },
  ],
  damen: [
    {
      slot: 1,
      name: 'Rapid Revolver Fan',
      shortDesc: 'Blockable 6-shot directional fan burst staggering opponents at mid-range.',
      cooldown: 12,
      damage: 13,
      windup: 0.12,
      duration: 0.50,
      range: 12.5,
      knockback: 3.0,
      hitstunSec: 0.58,
      unblockable: false,
      hitsGrounded: false,
      isCounter: false,
      isExtender: true,
      kind: 'projectile_volley',
    },
    {
      slot: 2,
      name: 'Solar Ignition Burst',
      shortDesc: 'UNBLOCKABLE point-blank radial explosion shattering guard and knocking foes into walls.',
      cooldown: 14,
      damage: 15,
      windup: 0.26,
      duration: 0.52,
      range: 4.4,
      knockback: 14.5,
      hitstunSec: 0.35,
      ragdollSec: 1.8,
      unblockable: true,
      hitsGrounded: false,
      isCounter: false,
      isExtender: false,
      kind: 'heavy_launch',
    },
    {
      slot: 3,
      name: 'High-Noon Blitz Shot',
      shortDesc: 'Tap: UNBLOCKABLE piercing beam (hits downed). Hold (0.22s): Overcharged Rail-Beam wall-pin.',
      cooldown: 16,
      damage: 16,
      windup: 0.34,
      duration: 0.58,
      range: 16.5,
      knockback: 11.0,
      hitstunSec: 0.40,
      ragdollSec: 1.6,
      unblockable: true,
      hitsGrounded: true,
      isCounter: false,
      isExtender: false,
      supportsHold: true,
      kind: 'beam_shot',
    },
    {
      slot: 4,
      name: 'Outlaw Dive Kick',
      shortDesc: 'Blockable forward aerial plunge kick smashing the ground for an AoE pop-up.',
      cooldown: 15,
      damage: 16,
      windup: 0.18,
      duration: 0.56,
      range: 6.4,
      knockback: 4.8,
      hitstunSec: 0.72,
      unblockable: false,
      hitsGrounded: false,
      isCounter: false,
      isExtender: false,
      kind: 'launcher',
    },
  ],
};

export function getTsbSkillSpec(fighterId: FighterId, slot: 1 | 2 | 3 | 4): TsbSkillSpec {
  return TSB_CHARACTER_KITS[fighterId][slot - 1];
}

export function isTsbHoldSlot(fighterId: FighterId, slot: 1 | 2 | 3 | 4): boolean {
  return Boolean(TSB_CHARACTER_KITS[fighterId][slot - 1]?.supportsHold);
}

/**
 * M1 Jump-Hold Suppression (TSB only):
 * Suppresses jumping during active M1 swings or mid-chain (comboStep 1 or 2 within chain window)
 * so holding Jump for Mini-Uppercut never causes unwanted bunny-hops.
 * Fresh jump after Hit 3 recovery (comboStep === 3 && actionState !== 'attack') is NOT suppressed -> allows Downslam!
 */
export function shouldSuppressTsbJump(params: {
  actionState: string;
  isM1Swinging?: boolean;
  comboStep: number;
  timeSinceLastM1Sec?: number;
}): boolean {
  if (params.isM1Swinging || params.actionState === 'attack') {
    return true;
  }
  if (params.comboStep === 1 || params.comboStep === 2) {
    const elapsed = params.timeSinceLastM1Sec ?? 0;
    if (elapsed <= TSB_M1_CHAIN_WINDOW_SEC) {
      return true;
    }
  }
  return false;
}

export function isTsbMode(gameMode: string | undefined | null): boolean {
  return gameMode === 'tsb_battlegrounds';
}

/**
 * Strict Right-Handed Horizontal Camera Basis on XZ plane:
 * - camForward = normalize(sin(yaw), 0, cos(yaw))
 * - camRight   = normalize(cross(camForward, (0,1,0))) = (-cos(yaw), 0, sin(yaw))
 * Moving along +camRight ALWAYS goes strictly screen-right; -camRight strictly screen-left.
 */
export function computeTsbCameraBasis(yaw: number): {
  fwdX: number;
  fwdZ: number;
  rightX: number;
  rightZ: number;
} {
  const fwdX = Math.sin(yaw);
  const fwdZ = Math.cos(yaw);
  const rightX = -Math.cos(yaw);
  const rightZ = Math.sin(yaw);
  return { fwdX, fwdZ, rightX, rightZ };
}

/**
 * Normalizes horizontal movement input across all 360° directions so forward, back,
 * left, right, and diagonals run at identical full speed without sluggishness near screen edges.
 */
export function resolveTsbMoveInputVector(
  moveX: number,
  moveZ: number
): { hasInput: boolean; dirX: number; dirZ: number; speedScale: number } {
  if (!Number.isFinite(moveX) || !Number.isFinite(moveZ)) {
    return { hasInput: false, dirX: 0, dirZ: 0, speedScale: 0 };
  }
  const mag = Math.hypot(moveX, moveZ);
  if (mag <= 0.08) {
    return { hasInput: false, dirX: 0, dirZ: 0, speedScale: 0 };
  }
  const dirX = moveX / mag;
  const dirZ = moveZ / mag;
  // Smooth micro-nudge ramp below 0.22, full uniform 1.0 run speed at >= 0.22 in all directions
  const speedScale = mag >= 0.22 ? 1.0 : 0.55 + ((mag - 0.08) / 0.14) * 0.45;
  return { hasInput: true, dirX, dirZ, speedScale };
}

/**
 * Grounded Roblox movement velocity integrator (zero ice-skating drift).
 * - On ground with input: accelerates to target speed within <= 0.04s and snaps cleanly on reversal.
 * - On ground without input: applies high stopping friction (groundStopDamping = 45), snapping < 0.15 to 0.
 * - Airborne: smooth mid-air drift without erasing jump momentum.
 */
export function stepTsbGroundedVelocity(params: {
  vx: number;
  vz: number;
  inputDirX: number;
  inputDirZ: number;
  hasInput: boolean;
  grounded: boolean;
  targetSpeed: number;
  dt: number;
}): { vx: number; vz: number } {
  const { vx, vz, inputDirX, inputDirZ, hasInput, grounded, targetSpeed, dt } = params;
  if (dt <= 0) return { vx, vz };
  if (grounded) {
    if (!hasInput || targetSpeed <= 0.001) {
      const decay = Math.exp(-TSB_GROUND_STOP_DAMPING * dt);
      const nvx = vx * decay;
      const nvz = vz * decay;
      if (Math.hypot(nvx, nvz) < TSB_GROUND_STOP_EPS) {
        return { vx: 0, vz: 0 };
      }
      return { vx: nvx, vz: nvz };
    }
    const tvx = inputDirX * targetSpeed;
    const tvz = inputDirZ * targetSpeed;
    const alpha = 1 - Math.exp(-TSB_GROUND_ACCEL_DAMPING * dt);
    const reversing = vx * tvx + vz * tvz < 0;
    const baseVx = reversing ? 0 : vx;
    const baseVz = reversing ? 0 : vz;
    return {
      vx: baseVx + (tvx - baseVx) * alpha,
      vz: baseVz + (tvz - baseVz) * alpha,
    };
  }

  // Airborne drift & gentle steering
  if (!hasInput || targetSpeed <= 0.001) {
    const airDrag = Math.exp(-1.8 * dt);
    return { vx: vx * airDrag, vz: vz * airDrag };
  }
  const tvx = inputDirX * targetSpeed;
  const tvz = inputDirZ * targetSpeed;
  const airAlpha = 1 - Math.exp(-12.0 * dt);
  return {
    vx: vx + (tvx - vx) * airAlpha,
    vz: vz + (tvz - vz) * airAlpha,
  };
}

/**
 * Side Dash (A+Q / D+Q) travel speed/distance scales down proportionally with HP%.
 * At 100% HP -> full side speed; at 10% HP -> near minimum speed.
 */
export function computeTsbSideDashSpeed(hp: number, maxHp = TSB_MAX_HP): number {
  const ratio = Math.max(0.08, Math.min(1, hp / Math.max(1, maxHp)));
  const minS = TSB_DASH_CONFIG.sideMinSpeed;
  const maxS = TSB_DASH_CONFIG.sideBaseSpeed;
  return Number((minS + (maxS - minS) * ratio).toFixed(2));
}

export function computeTsbSideDashDistance(hp: number, maxHp = TSB_MAX_HP): number {
  return Number((computeTsbSideDashSpeed(hp, maxHp) * TSB_DASH_CONFIG.sideDurationSec).toFixed(2));
}

export type TsbDashDirection = 'front' | 'back' | 'left' | 'right';

/**
 * Lateral A/D (|right| >= 0.35) ALWAYS takes strict priority over W/S so angled side pulls
 * never turn into accidental front/back dashes.
 * Expects moveX < 0 for Left (A), moveX > 0 for Right (D), moveZ >= 0.50 for Back (S), otherwise Front.
 */
export function resolveTsbDashDirection(moveX: number, moveZ: number): TsbDashDirection {
  const absX = Math.abs(moveX);
  if (absX >= 0.35) {
    return moveX < 0 ? 'left' : 'right';
  }
  if (moveZ >= 0.50) {
    return 'back';
  }
  return 'front';
}

/**
 * Camera-relative intent resolver (fwd > 0 is W/Up, fwd < 0 is S/Down, right > 0 is D/Right, right < 0 is A/Left).
 * Lateral A/D (|right| >= 0.35) ALWAYS takes strict priority over W/S; Back triggers at fwd <= -0.50.
 */
export function resolveTsbDashDirectionFromCameraIntent(
  fwd: number,
  right: number
): TsbDashDirection {
  if (Math.abs(right) >= 0.35) {
    return right < 0 ? 'left' : 'right';
  }
  if (fwd <= -0.50) {
    return 'back';
  }
  return 'front';
}

/**
 * In Shift-Lock, moving backward (dot(wishDir, camForward) < -0.35) uses an 85% backpedal stride speed
 * while keeping forward/strafe at 100%. Free-orbit (Shift-Lock OFF) runs at 100% in all directions.
 */
export function resolveTsbDirectionalSpeedMult(
  shiftLock: boolean,
  aimYaw: number,
  dirX: number,
  dirZ: number
): number {
  if (!shiftLock || (dirX === 0 && dirZ === 0)) {
    return 1.0;
  }
  const fwdX = Math.sin(aimYaw);
  const fwdZ = Math.cos(aimYaw);
  const fwdDot = dirX * fwdX + dirZ * fwdZ;
  return fwdDot < -0.35 ? TSB_BACKPEDAL_SPEED_MULT : 1.0;
}

/**
 * Single-Source-of-Truth 360-degree analog movement vector from camera basis vectors.
 * Identical whether Shift-Lock is ON or OFF (Shift-Lock affects character facing yaw ONLY).
 */
export function computeTsbCameraWorldWishDir(
  camFwdX: number,
  camFwdZ: number,
  camRightX: number,
  camRightZ: number,
  forwardAmount: number,
  rightAmount: number
): { x: number; z: number; mag: number } {
  const wx = camFwdX * forwardAmount + camRightX * rightAmount;
  const wz = camFwdZ * forwardAmount + camRightZ * rightAmount;
  const mag = Math.hypot(wx, wz);
  if (mag < 1e-6) {
    return { x: 0, z: 0, mag: 0 };
  }
  if (mag > 1) {
    return { x: wx / mag, z: wz / mag, mag: 1 };
  }
  return { x: wx, z: wz, mag };
}

/**
 * Smooth C-Dash, L-Dash, and Evasive curving steering toward the updated camera target direction.
 */
export function steerTsbDashVelocity(params: {
  currentDirX: number;
  currentDirZ: number;
  targetDirX: number;
  targetDirZ: number;
  speed: number;
  dt: number;
  turnRate?: number;
}): { dirX: number; dirZ: number; vx: number; vz: number } {
  const { currentDirX, currentDirZ, targetDirX, targetDirZ, speed, dt, turnRate = TSB_DASH_CONFIG.dashCurveRate } = params;
  const tLen = Math.hypot(targetDirX, targetDirZ);
  const tx = tLen > 1e-5 ? targetDirX / tLen : currentDirX;
  const tz = tLen > 1e-5 ? targetDirZ / tLen : currentDirZ;
  const alpha = dt > 0 ? 1 - Math.exp(-turnRate * dt) : 0;
  let nx = currentDirX + (tx - currentDirX) * alpha;
  let nz = currentDirZ + (tz - currentDirZ) * alpha;
  const nLen = Math.hypot(nx, nz);
  if (nLen > 1e-5) {
    nx /= nLen;
    nz /= nLen;
  } else {
    nx = tx;
    nz = tz;
  }
  return {
    dirX: nx,
    dirZ: nz,
    vx: nx * speed,
    vz: nz * speed,
  };
}

/**
 * Mid-Dash Cartwheel Branch: Pressing Space/Q mid-Front Dash cancels immediately into Cartwheel Evade Roll.
 */
export function canBranchFrontDashToCartwheel(
  actionState: string,
  dashDir: string | undefined,
  dashSubType: string | null | undefined
): boolean {
  if (actionState !== 'dash' || dashDir !== 'front') return false;
  return (
    dashSubType === 'front_cartwheel_punch' ||
    dashSubType === 'front_superman' ||
    dashSubType === 'front_pure_cartwheel'
  );
}

/**
 * Jump-Cancel Momentum Hop: Pressing Space during the final 0.10s of a Side Dash or Cartwheel
 * launches an airborne hop preserving dash horizontal momentum.
 */
export function canTriggerTsbJumpCancelHop(
  actionState: string,
  dashSubType: string | null | undefined,
  actionTimer: number
): boolean {
  if (actionState !== 'dash') return false;
  if (actionTimer > TSB_DASH_CONFIG.jumpCancelWindowSec + 1e-4) return false;
  return (
    dashSubType === 'side_left' ||
    dashSubType === 'side_right' ||
    dashSubType === 'back_roll' ||
    dashSubType === 'back_cartwheel' ||
    dashSubType === 'front_pure_cartwheel' ||
    dashSubType === 'cartwheel_evade'
  );
}

/**
 * Dash-to-Skill Momentum Cancel (Q -> 1-4): Carries clean dash momentum into skill startup.
 */
export function resolveTsbDashMomentumCancel(
  dashDirX: number,
  dashDirZ: number,
  dashSpeed: number,
  skillFwdX: number,
  skillFwdZ: number
): { vx: number; vz: number } {
  const carrySpeed = Math.max(12.5, Math.min(22.0, dashSpeed * 0.85));
  const bx = dashDirX * 0.68 + skillFwdX * 0.32;
  const bz = dashDirZ * 0.68 + skillFwdZ * 0.32;
  const len = Math.hypot(bx, bz);
  if (len < 1e-5) {
    return { vx: skillFwdX * carrySpeed, vz: skillFwdZ * carrySpeed };
  }
  return {
    vx: (bx / len) * carrySpeed,
    vz: (bz / len) * carrySpeed,
  };
}

/**
 * Computes Front Dash punch damage (4% standard, 5.3% point-blank).
 */
export function computeTsbFrontDashDamage(dist: number): number {
  return dist <= TSB_DASH_CONFIG.frontPointBlankDist
    ? TSB_DASH_CONFIG.frontPointBlankDamage
    : TSB_DASH_CONFIG.frontDamage;
}

/**
 * Forward Oriented Bounding Box (OBB) check for M1 & close melee strikes.
 * Matches attacker facing rotY and attacker ground height.
 */
export function isTargetInsideForwardObb(params: {
  attackerX: number;
  attackerGroundY: number;
  attackerZ: number;
  attackerRotY: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  minFwd?: number;
  maxFwd?: number;
  halfW?: number;
  minH?: number;
  maxH?: number;
  targetRadius?: number;
}): boolean {
  const {
    attackerX,
    attackerGroundY,
    attackerZ,
    attackerRotY,
    targetX,
    targetY,
    targetZ,
    minFwd = TSB_M1_OBB.minFwd,
    maxFwd = TSB_M1_OBB.maxFwd,
    halfW = TSB_M1_OBB.halfW,
    minH = TSB_M1_OBB.minH,
    maxH = TSB_M1_OBB.maxH,
    targetRadius = 0,
  } = params;
  const { fwdX, fwdZ, rightX, rightZ } = computeTsbCameraBasis(attackerRotY);
  const dx = targetX - attackerX;
  const dz = targetZ - attackerZ;
  const fwdDist = dx * fwdX + dz * fwdZ;
  const latDist = Math.abs(dx * rightX + dz * rightZ);
  const relY = targetY - attackerGroundY;
  return (
    fwdDist >= minFwd - targetRadius &&
    fwdDist <= maxFwd + targetRadius &&
    latDist <= halfW + targetRadius &&
    relY >= minH - 0.35 &&
    relY <= maxH
  );
}

/**
 * Checks if a defender's frontal 120-degree Block cone intercepts an attack originating from (attackerX, attackerZ).
 */
export function isWithinFrontalBlockCone(
  defenderX: number,
  defenderZ: number,
  defenderRotY: number,
  attackerX: number,
  attackerZ: number
): boolean {
  const dx = attackerX - defenderX;
  const dz = attackerZ - defenderZ;
  const distSq = dx * dx + dz * dz;
  if (distSq < 1e-6) return true;
  const dist = Math.sqrt(distSq);
  const fwdX = Math.sin(defenderRotY);
  const fwdZ = Math.cos(defenderRotY);
  const dot = (dx * fwdX + dz * fwdZ) / dist;
  return dot >= TSB_BLOCK_CONE_COS;
}

export type TsbBlockResolution =
  | 'unblocked'
  | 'perfect_block'
  | 'blocked'
  | 'guard_broken_skill'
  | 'guard_broken_backstab';

export function resolveTsbBlockOutcome(params: {
  defenderBlocking: boolean;
  defenderX: number;
  defenderZ: number;
  defenderRotY: number;
  attackerX: number;
  attackerZ: number;
  unblockable: boolean;
  isM1OrDash: boolean;
  blockStartedAtSec: number;
  nowSec: number;
}): TsbBlockResolution {
  if (!params.defenderBlocking) return 'unblocked';
  const frontal = isWithinFrontalBlockCone(
    params.defenderX,
    params.defenderZ,
    params.defenderRotY,
    params.attackerX,
    params.attackerZ
  );
  if (!frontal) {
    return 'guard_broken_backstab';
  }
  if (params.unblockable) {
    return 'guard_broken_skill';
  }
  if (
    params.isM1OrDash &&
    params.nowSec - params.blockStartedAtSec <= TSB_PERFECT_BLOCK_WINDOW_SEC + 1e-6
  ) {
    return 'perfect_block';
  }
  return 'blocked';
}

/**
 * Determines the empowered M1 tier from Perfect Block & Black Flash chain state.
 * - Normal M1 -> normal damage
 * - If blackFlashReady -> 24% Black Flash (consumed)
 * - Else if critReady -> 10% Crit (consumed, starts 4.0s Black Flash window if followed by Perfect Block)
 */
export function resolveEmpoweredM1Tier(params: {
  baseDamage: number;
  critReady: boolean;
  blackFlashReady: boolean;
  isM1OrUppercutOrDownslam: boolean;
}): {
  damage: number;
  tier: 'normal' | 'crit' | 'black_flash';
  consumedCrit: boolean;
  consumedBlackFlash: boolean;
} {
  if (!params.isM1OrUppercutOrDownslam) {
    return {
      damage: params.baseDamage,
      tier: 'normal',
      consumedCrit: false,
      consumedBlackFlash: false,
    };
  }
  if (params.blackFlashReady) {
    return {
      damage: TSB_BLACK_FLASH_DAMAGE,
      tier: 'black_flash',
      consumedCrit: false,
      consumedBlackFlash: true,
    };
  }
  if (params.critReady) {
    return {
      damage: TSB_CRIT_M1_DAMAGE,
      tier: 'crit',
      consumedCrit: true,
      consumedBlackFlash: false,
    };
  }
  return {
    damage: params.baseDamage,
    tier: 'normal',
    consumedCrit: false,
    consumedBlackFlash: false,
  };
}

/**
 * Counter-dashing into an enemy's side dash places the attacker cleanly behind the target's recovery.
 */
export function computeSideDashCounterPosition(
  targetX: number,
  targetZ: number,
  targetRotY: number,
  arenaRadius: number
): { x: number; z: number; rotY: number } {
  const behindX = targetX - Math.sin(targetRotY) * 1.9;
  const behindZ = targetZ - Math.cos(targetRotY) * 1.9;
  const r = Math.hypot(behindX, behindZ);
  const clampR = Math.max(1, arenaRadius - 1.5);
  const scale = r > clampR ? clampR / r : 1;
  return {
    x: Number((behindX * scale).toFixed(3)),
    z: Number((behindZ * scale).toFixed(3)),
    rotY: targetRotY,
  };
}

/**
 * Pure camera helpers for Free 360° Orbit Camera (-12°..+65°) + Zoom Clamp.
 */
export function clampTsbCameraPitch(pitchRad: number): number {
  return Math.max(TSB_CAMERA_CONFIG.minPitchRad, Math.min(TSB_CAMERA_CONFIG.maxPitchRad, pitchRad));
}

export function clampTsbCameraZoom(dist: number): number {
  return Math.max(TSB_CAMERA_CONFIG.minZoom, Math.min(TSB_CAMERA_CONFIG.maxZoom, dist));
}

/**
 * Pulls camera forward along the pivot -> desiredCam ray if blocked by obstacles OR terrain floor.
 * Prevents under-floor clipping even when looking upward from -12° pitch.
 */
export function computeTsbTerrainCameraPullIn(
  lookX: number,
  lookY: number,
  lookZ: number,
  desiredCamX: number,
  desiredCamY: number,
  desiredCamZ: number,
  obstacles: Array<MapObstacle & { destroyed?: boolean }>,
  getTerrainHeight: (x: number, z: number) => number,
  minGroundClearance = 0.52
): number {
  const dx = desiredCamX - lookX;
  const dy = desiredCamY - lookY;
  const dz = desiredCamZ - lookZ;
  const fullDist = Math.hypot(dx, dy, dz);
  if (fullDist < 0.05) return 1.0;

  let bestT = 1.0;
  const steps = 16;
  for (let s = 1; s <= steps; s++) {
    const t = s / steps;
    const sx = lookX + dx * t;
    const sy = lookY + dy * t;
    const sz = lookZ + dz * t;

    const floorY = getTerrainHeight(sx, sz) + minGroundClearance;
    if (sy < floorY) {
      bestT = Math.min(bestT, Math.max(0.24, (s - 0.5) / steps));
      break;
    }

    let blocked = false;
    for (let i = 0; i < obstacles.length; i++) {
      const obs = obstacles[i];
      if (obs.destroyed) continue;
      const margin = 0.42;
      if (
        sx >= obs.x - obs.halfW - margin &&
        sx <= obs.x + obs.halfW + margin &&
        sz >= obs.z - obs.halfD - margin &&
        sz <= obs.z + obs.halfD + margin &&
        sy >= -0.2 &&
        sy <= obs.topY + 0.35
      ) {
        blocked = true;
        break;
      }
    }
    if (blocked) {
      bestT = Math.min(bestT, Math.max(0.24, (s - 0.65) / steps));
      break;
    }
  }
  return bestT;
}

export function nextDummyMode(current: TsbDummyMode): TsbDummyMode {
  if (current === 'idle') return 'auto_block';
  if (current === 'auto_block') return 'auto_evasive';
  return 'idle';
}

/**
 * Checks whether an enemy knocked back by 4th M1 / Front Dash hits any obstacle wall/pillar or arena outer boundary.
 */
export function findNearestWallForCombo<T extends MapObstacle & { destroyed?: boolean }>(
  x: number,
  relY: number,
  z: number,
  obstacles: T[],
  arenaRadius: number,
  range: number = TSB_WALL_COMBO.wallCheckRange
): { hitWall: boolean; obstacle: T | null; nx: number; nz: number } {
  for (const obs of obstacles) {
    if (obs.destroyed) continue;
    if (obs.topY < 1.8) continue;
    if (relY > obs.topY + 0.5) continue;
    const dx = Math.abs(x - obs.x) - obs.halfW;
    const dz = Math.abs(z - obs.z) - obs.halfD;
    if (dx <= range && dz <= range) {
      const len = Math.max(0.001, Math.hypot(x - obs.x, z - obs.z));
      return {
        hitWall: true,
        obstacle: obs,
        nx: (obs.x - x) / len,
        nz: (obs.z - z) / len,
      };
    }
  }
  const rad = Math.hypot(x, z);
  if (rad >= arenaRadius - range) {
    const len = Math.max(0.001, rad);
    return {
      hitWall: true,
      obstacle: null,
      nx: x / len,
      nz: z / len,
    };
  }
  return { hitWall: false, obstacle: null, nx: 0, nz: 0 };
}
