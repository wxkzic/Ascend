// Movement and animation tuning shared by client and server.
// Speeds are studs/second, times are seconds, angles are degrees.

export const Move = {
	WalkSpeed: 9,
	RunSpeed: 18,
	SprintSpeed: 28,
	/** WalkSpeed while an attack is playing. */
	AttackSpeed: 4,
	/** Studs covered by one full gait cycle (two steps) at each speed tier. */
	Stride: { Walk: 7, Run: 9.5, Sprint: 11 },
	/** Turn Shift-lock off so Left Shift can sprint. */
	DisableShiftLock: true,
};

export const Dash = {
	// About 26 studs per dash (speed held, then braking: inQuad).
	StartSpeed: 112,
	EndSpeed: 38,
	Duration: 0.3,
	/** Backstep speed relative to a dash (about 15 studs). */
	BackstepScale: 0.68,
	Cooldown: 0.55,
	/** One dash per airtime. */
	AirDashes: 1,
	AfterimageInterval: 0.07,
};

export const Camera = {
	BaseFov: 70,
	SprintFov: 77,
	DashFovKick: 9,
};

export const Combo = {
	/** A click this long before a step's cancel point is queued instead of dropped. */
	Buffer: 0.3,
	/** The combo resets when no attack follows within this time after a step's cancel point. */
	ResetAfter: 0.55,
	HeavyCooldown: 1.6,
	/** Cooldown shared by the combo branches (Flurry, CrossCut) and Rush. */
	BranchCooldown: 0.9,
	/** Rush needs at least this much speed (studs/s) when M1 is pressed. */
	RushMinSpeed: 22,
};

/**
 * Shadow Step skill: throw the dagger at a mob, blink behind it, two cuts, hop
 * back. Times are seconds into the ShadowStep clip; the server uses the same
 * times to apply damage, so keep clip and server in step by editing them here.
 */
export const ShadowStep = {
	Range: 42,
	Cooldown: 8,
	/** Studs behind the target where you reappear. */
	Behind: 3.4,
	/** Damage per hit (hit1, hit2). Applied by the server to non-player humanoids only. */
	Damage: [12, 26],
	Times: {
		throw: 0.24,
		/** Dagger flight time from hand to target. */
		flight: 0.14,
		vanish: 0.36,
		blink: 0.4,
		appear: 0.42,
		hit1: 0.56,
		hit2: 0.72,
		retreat: 0.86,
	},
	/** Burst away from the target after the second cut (studs/s at start). */
	RetreatSpeed: 74,
};
