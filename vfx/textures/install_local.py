"""Copy vfx/textures/out/*.png into Roblox Studio's content folder so they load in Studio as
rbxasset://textures/ascend/<Name>.png without uploading. Works on this computer only; rerun after a
Studio update, and restart Studio after redrawing (it caches a file for the session)."""
import glob, os, shutil

out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out")
versions = os.path.join(os.environ["LOCALAPPDATA"], "Roblox", "Versions")
studios = [d for d in glob.glob(os.path.join(versions, "*")) if os.path.exists(os.path.join(d, "RobloxStudioBeta.exe"))]
if not studios:
    raise SystemExit("Roblox Studio not found under " + versions)
for studio in studios:
    dest = os.path.join(studio, "content", "textures", "ascend")
    os.makedirs(dest, exist_ok=True)
    for png in glob.glob(os.path.join(out, "*.png")):
        shutil.copy2(png, dest)
    print("installed into", dest)
