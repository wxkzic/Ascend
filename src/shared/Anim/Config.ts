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
