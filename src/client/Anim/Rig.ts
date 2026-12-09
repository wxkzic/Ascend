// Finds the 15 R15 body joints on a character and writes their Transform.
// Works with classic Motor6D rigs and with AnimationConstraint rigs
// (Workspace.AvatarJointUpgrade).

import { JOINTS, JointName } from "./Pose";

const JOINT_PART: Record<JointName, string> = {
	Root: "LowerTorso",
	Waist: "UpperTorso",
	Neck: "Head",
	RightShoulder: "RightUpperArm",
	RightElbow: "RightLowerArm",
	RightWrist: "RightHand",
	LeftShoulder: "LeftUpperArm",
	LeftElbow: "LeftLowerArm",
	LeftWrist: "LeftHand",
	RightHip: "RightUpperLeg",
	RightKnee: "RightLowerLeg",
	RightAnkle: "RightFoot",
	LeftHip: "LeftUpperLeg",
	LeftKnee: "LeftLowerLeg",
	LeftAnkle: "LeftFoot",
};

export type Joint = Motor6D | AnimationConstraint;

export interface Rig {
	model: Model;
	humanoid: Humanoid;
	root: BasePart;
	joints: Record<JointName, Joint>;
}

function findJoint(model: Model, joint: JointName): Joint | undefined {
	const part = model.FindFirstChild(JOINT_PART[joint]);
	if (!part) return undefined;
	for (const child of part.GetChildren()) {
		if (child.Name === joint && (child.IsA("Motor6D") || child.IsA("AnimationConstraint"))) return child;
	}
	return undefined;
}

/** Returns the rig, or the number of joints found if the model can't be driven yet. */
export function resolveRig(model: Model): Rig | number {
	const humanoid = model.FindFirstChildOfClass("Humanoid");
	const root = model.FindFirstChild("HumanoidRootPart");
	if (!humanoid || !root || !root.IsA("BasePart") || humanoid.RigType !== Enum.HumanoidRigType.R15) return 0;

	const joints = {} as Record<JointName, Joint>;
	let found = 0;
	for (const name of JOINTS) {
		const joint = findJoint(model, name);
		if (joint) {
			joints[name] = joint;
			found++;
		}
	}
	if (found < JOINTS.size()) return found;
	return { model, humanoid, root, joints };
}

export function setTransform(joint: Joint, cf: CFrame) {
	joint.Transform = cf;
}

/**
 * Stops Roblox's default animations on this rig so they don't overwrite our
 * transforms. Returns a cleanup function.
 */
export function silenceDefaultAnimations(rig: Rig): () => void {
	const connections: RBXScriptConnection[] = [];
	const killAnimate = (child: Instance) => {
		// Only the owning client runs the Animate LocalScript; removing it there is enough.
		if (child.Name === "Animate" && (child.IsA("LocalScript") || child.IsA("Script"))) {
			child.Destroy();
		}
	};
	rig.model.GetChildren().forEach(killAnimate);
	connections.push(rig.model.ChildAdded.Connect(killAnimate));

	const animator = rig.humanoid.FindFirstChildOfClass("Animator");
	if (animator) {
		for (const track of animator.GetPlayingAnimationTracks()) track.Stop(0);
		connections.push(animator.AnimationPlayed.Connect((track) => track.Stop(0)));
	}
	return () => connections.forEach((c) => c.Disconnect());
}
