// Damped springs used for secondary motion. A spring with damping < 1 overshoots
// slightly, which gives poses follow-through instead of stopping dead on a key.

const MAX_STEP = 1 / 120;

export class Spring {
	value: number;
	velocity = 0;
	target: number;

	constructor(
		initial: number,
		public frequency: number,
		public damping: number,
	) {
		this.value = initial;
		this.target = initial;
	}

	impulse(v: number) {
		this.velocity += v;
	}

	step(dt: number): number {
		const w = 2 * math.pi * this.frequency;
		const k = w * w;
		const c = 2 * this.damping * w;
		let remaining = dt;
		while (remaining > 0) {
			const h = math.min(remaining, MAX_STEP);
			// Semi-implicit Euler: stable at these sub-step sizes.
			this.velocity += (k * (this.target - this.value) - c * this.velocity) * h;
			this.value += this.velocity * h;
			remaining -= h;
		}
		return this.value;
	}
}

export class Spring3 {
	value: Vector3;
	velocity = Vector3.zero;
	target: Vector3;

	constructor(
		initial: Vector3,
		public frequency: number,
		public damping: number,
	) {
		this.value = initial;
		this.target = initial;
	}

	impulse(v: Vector3) {
		this.velocity = this.velocity.add(v);
	}

	step(dt: number, frequencyScale = 1): Vector3 {
		const w = 2 * math.pi * this.frequency * frequencyScale;
		const k = w * w;
		const c = 2 * this.damping * w;
		let remaining = dt;
		let value = this.value;
		let velocity = this.velocity;
		const target = this.target;
		while (remaining > 0) {
			const h = math.min(remaining, MAX_STEP);
			velocity = velocity.add(target.sub(value).mul(k).sub(velocity.mul(c)).mul(h));
			value = value.add(velocity.mul(h));
			remaining -= h;
		}
		this.value = value;
		this.velocity = velocity;
		return value;
	}

	reset(v: Vector3) {
		this.value = v;
		this.target = v;
		this.velocity = Vector3.zero;
	}
}
