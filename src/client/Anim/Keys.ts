// Input bindings for the local player (keyboard/mouse and gamepad).
// Sprint is Left Shift (hold) / L3 (toggle), handled in the Controller.

export const ATTACK_KEYS = new Set<Enum.UserInputType | Enum.KeyCode>([
	Enum.UserInputType.MouseButton1,
	Enum.KeyCode.ButtonX,
	Enum.KeyCode.ButtonR2,
]);
export const HEAVY_KEYS = new Set<Enum.UserInputType | Enum.KeyCode>([
	Enum.UserInputType.MouseButton2,
	Enum.KeyCode.R,
	Enum.KeyCode.ButtonY,
]);
export const DASH_KEYS = new Set<Enum.UserInputType | Enum.KeyCode>([Enum.KeyCode.Q, Enum.KeyCode.ButtonB]);
export const LOCK_KEYS = new Set<Enum.UserInputType | Enum.KeyCode>([
	Enum.KeyCode.LeftControl,
	Enum.KeyCode.RightControl,
]);
export const WALK_KEYS = new Set<Enum.UserInputType | Enum.KeyCode>([Enum.KeyCode.C]);
export const SKILL_KEYS = new Set<Enum.UserInputType | Enum.KeyCode>([Enum.KeyCode.E, Enum.KeyCode.ButtonR1]);
