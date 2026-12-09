// A pose is a rotation (degrees, X/Y/Z Euler) and an offset (studs) per R15 joint,
// applied as Motor6D.Transform. Axis cheat sheet for the default R15 rig
// (character faces -Z, +X is its right):
//
//   Root (whole body) / Waist:  -X lean forward, +Y turn left, +Z lean left
//   Neck:                       +X look up,      +Y look left
//   Shoulder:                   +X raise forward, Z out to the side (right +Z, left -Z), Y twists the arm
//   Elbow:                      +X bend
//   Wrist:                      +X bend back (palm side), Z tilts the hand
//   Hip:                        +X leg forward,  Z out to the side (right +Z, left -Z)
//   Knee:                       -X bend
//   Ankle:                      +X toes up

export const JOINTS = [
	"Root",
	"Waist",
	"Neck",
	"RightShoulder",
	"RightElbow",
	"RightWrist",
	"LeftShoulder",
	"LeftElbow",
	"LeftWrist",
	"RightHip",
	"RightKnee",
	"RightAnkle",
	"LeftHip",
	"LeftKnee",
	"LeftAnkle",
] as const;

export type JointName = (typeof JOINTS)[number];

export const LEG_JOINTS: ReadonlySet<JointName> = new Set<JointName>([
	"RightHip",
	"RightKnee",
	"RightAnkle",
	"LeftHip",
	"LeftKnee",
	"LeftAnkle",
]);

export interface JointPose {
	r: Vector3;
	p: Vector3;
}

export type Pose = Record<JointName, JointPose>;

export function emptyPose(): Pose {
	const pose = {} as Pose;
	for (const j of JOINTS) pose[j] = { r: Vector3.zero, p: Vector3.zero };
	return pose;
}

/** Adds rotation (and optional offset) to one joint in place. */
export function add(pose: Pose, joint: JointName, rx: number, ry: number, rz: number, p?: Vector3) {
	const jp = pose[joint];
	jp.r = jp.r.add(new Vector3(rx, ry, rz));
	if (p) jp.p = jp.p.add(p);
}

export function lerpJoint(a: JointPose, b: JointPose, t: number): JointPose {
	return { r: a.r.Lerp(b.r, t), p: a.p.Lerp(b.p, t) };
}

const RAD = math.pi / 180;

export function toCFrame(jp: JointPose): CFrame {
	return new CFrame(jp.p).mul(CFrame.Angles(jp.r.X * RAD, jp.r.Y * RAD, jp.r.Z * RAD));
}
