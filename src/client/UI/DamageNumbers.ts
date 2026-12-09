// Floating damage numbers over a hit mob: pop in large, settle, rise and fade.

import { Debris, Players, TweenService } from "@rbxts/services";

const WHITE = Color3.fromRGB(255, 255, 255);
const HEAVY = Color3.fromRGB(214, 196, 255);
const STROKE = Color3.fromRGB(70, 40, 160);
const LIFE = 0.75;

export function popDamage(root: BasePart, amount: number, heavy: boolean) {
	const gui = new Instance("BillboardGui");
	gui.Name = "AscendDamage";
	gui.Adornee = root;
	gui.AlwaysOnTop = true;
	gui.LightInfluence = 0;
	gui.MaxDistance = 140;
	gui.Size = UDim2.fromOffset(140, 60);
	const jitter = new Vector3(math.random() * 2.4 - 1.2, 0, math.random() * 2.4 - 1.2);
	gui.StudsOffsetWorldSpace = jitter.add(new Vector3(0, 2.8, 0));

	const size = heavy ? 34 : 26;
	const label = new Instance("TextLabel");
	label.BackgroundTransparency = 1;
	label.Size = UDim2.fromScale(1, 1);
	label.Font = Enum.Font.GothamBlack;
	label.Text = tostring(math.round(amount));
	label.TextColor3 = heavy ? HEAVY : WHITE;
	label.TextSize = size * 1.6;
	label.Parent = gui;
	const stroke = new Instance("UIStroke");
	stroke.Color = STROKE;
	stroke.Thickness = heavy ? 2.5 : 2;
	stroke.Parent = label;
	gui.Parent = Players.LocalPlayer.FindFirstChildOfClass("PlayerGui");

	TweenService.Create(label, new TweenInfo(0.12, Enum.EasingStyle.Back, Enum.EasingDirection.Out), {
		TextSize: size,
	}).Play();
	TweenService.Create(gui, new TweenInfo(LIFE, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), {
		StudsOffsetWorldSpace: gui.StudsOffsetWorldSpace.add(new Vector3(0, 1.8, 0)),
	}).Play();
	const fade = new TweenInfo(LIFE * 0.45, Enum.EasingStyle.Quad, Enum.EasingDirection.In, 0, false, LIFE * 0.55);
	TweenService.Create(label, fade, { TextTransparency: 1 }).Play();
	TweenService.Create(stroke, fade, { Transparency: 1 }).Play();
	Debris.AddItem(gui, LIFE + 0.05);
}
