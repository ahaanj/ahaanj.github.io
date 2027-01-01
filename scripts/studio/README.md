# Portfolio demos

The portfolio serves the finished H.264 films from `public/demos/`. The normal static build needs neither Chrome nor the video toolchain. The viewer supports direct links such as `/demos/?watch=unimate`. The 3D monitors use separate JPG covers.

| Film | Length | Footage and interactive version |
| --- | --- | --- |
| UniMate | 28 s | Browser adaptation of the SwiftUI app at [e0f6a35](https://github.com/rayanali2/pip-pivothacks/tree/e0f6a35c8ab196db039e3cdcadc0f2630215df11). Uses the sample transcript, refund, lab and assignment from the two offline scenarios. No live microphone or Snowflake calls. |
| Phantom | 25 s | Captures a running [Phantom build](https://github.com/DraxAgon/IgnitionHackv7/tree/24f89813f5486d65299b28538276af4c6901b2ff), including its exported PDF. The interactive map uses that same build, measured clearing data, and illustrative projects. Background tiles use [NASA GIBS](https://nasa-gibs.github.io/gibs-api-docs/access-basics/) Terra MODIS surface reflectance in place of the original credentialed tiles. Tiles need internet access. |
| Dynamic Bar | 24 s | Offscreen renders of the [WPF views](https://github.com/ahaanj/dynamicbar/tree/4b1cf72fe9064407e8f43a4528f650f0c293a781) with staged control states and scrolling text. The browser preview runs independently and uses a sample track and weather. |
| Rocket Flight Computer | 24 s | Records the interactive telemetry viewer with an explicitly simulated series at 1 Hz. It also accepts a local file with the header from the Arduino sketch. |
| Keynote Study | 36 s | The existing Keynote Study video and hosted app remain in place. The source composition lives in the study app repository. |

The four new films use Remotion at 1920 × 1080 and 60 fps. The cursor, tap markers, framing, timing, score and sound cues are scripted. All browser previews are local to the current tab. The camera paths live in `Phantom.jsx`, `Dynamic.jsx` and `Interactive.jsx`. Update `timing.json` and `app/demos/catalog.ts` together when changing the edit.

## Check the exported homepage

The tower opens on Projects at `/`. Each project has a static address under `/projects/`. The same catalog powers the inline players at `/simple/`. Keep the original file keys stable for existing links such as `/demos/?watch=unimate`.

Build the site with `SITE_URL` set to `https://ahaanjacob.com`. Serve the export with `npm run preview -- --listen tcp://127.0.0.1:4310`. Run these checks from the repository root in a second terminal with Chrome installed.

```powershell
npm.cmd ci --prefix scripts/studio
node scripts/studio/homepage.cjs
node scripts/studio/check.cjs
```

Set `PORTFOLIO_TEST_PORT` in the test terminal if you use another loopback port. The homepage checks cover project links, playback during the transition to 3D, unavailable WebGL, both motion settings, keyboard access, simple mode, original bookmarks and Gameroom. The second suite exercises the finished films and interactive previews.

## Rebuild on Windows

Run these commands at the website root using Node 24, Chrome, PowerShell 7.6 with WPF, and Python with pypdfium2 and Pillow. The render scripts use a scratch directory in `node_modules/.studio`. Installing the root dependencies again may clear this directory.

```powershell
npm.cmd ci --prefix scripts/studio
node scripts/studio/phantom.cjs
git clone https://github.com/ahaanj/dynamicbar.git node_modules/.studio/dynamic
git -C node_modules/.studio/dynamic checkout --detach 4b1cf72fe9064407e8f43a4528f650f0c293a781
pwsh -NoProfile -File scripts/studio/windows.ps1
```

Skip cloning Dynamic Bar if the pinned checkout is present. The Phantom build script uses its own temporary clone and applies the map adjustments there. Start the website in a second terminal with `npm.cmd run dev -- --webpack --hostname 127.0.0.1 --port 4311`. With the site running, capture the map and render.

```powershell
node scripts/studio/capture.cjs
python scripts/studio/pages.py
node scripts/studio/render.cjs --stills phantom dynamic unimate flight
node scripts/studio/render.cjs phantom dynamic unimate flight
```

Pass just one film name for a single edit. Stills stay in the scratch directory. A successful full render replaces that film in `public/demos/`. The Dynamic Bar render also exports a browser-playable copy of its score. After changing an edit, run `node scripts/films.cjs` to extract all five monitor thumbnails and video posters from the finished MP4s. The `shots` table in that script sets the frame time in seconds for each project.

## Verify

Run `npm.cmd run build` and serve the export with `npm.cmd run preview -- --listen tcp://127.0.0.1:4310`. In another PowerShell terminal, run the suites in sequence.

```powershell
node --test (Get-ChildItem scripts -Filter '*.test.mjs').FullName
node scripts/studio/check.cjs
node scripts/studio/homepage.cjs
node scripts/studio/tower.cjs
node scripts/studio/garage.cjs
```

The first command covers the data, calculator, traffic, walking boundaries, water, billiards rules and shot physics. The Chrome scripts exercise previews, the homepage and the hidden lounge. The lounge checks also interrupt a room download and block storage inside a test tab to verify recovery.

For a manual walkthrough, choose Walk, use Look back (T on a keyboard) and select the clock. Move around the lounge with WASD or the touch pad and drag to look around. Select the table, a cabinet or a display case. Exit the activity and take the elevator back. In a project overview, open Detective Mode to check its diagram and chapter links. The nameplate offers the Batcomputer and Gotham Gazette.

For the flight log reader, provide a comma-separated .txt or .csv with this header and two or more rows of numeric data with increasing timestamps. The preview reads up to 4,096 rows and 300 KB locally.

```text
Time(ms),Heading,Roll,Pitch,Temp(C),Pressure(Pa),Altitude(m)
```

## Lounge displays

The arcade covers and silent loops are captured from the playable games. To refresh them after a game change, build the site, start `npm run preview`, then run `node scripts/studio/arcade-previews.cjs` from the repository root. The recorder verifies that the shot goes in and the runner lands on the fourth roof. Rebuild to include the new files in the export. The cabinets show a still at a distance and for visitors who prefer reduced motion.

The basement car uses the detailed coupe with its own lighting. The lighter mesh serves as a fallback if the detailed asset fails to load.

## Glass car gallery

In Walk around, walk over to the showroom or press G to face it. Tap or click the glass, or aim at it and press E. Drag or use the arrow keys to orbit, pinch or scroll to zoom, and use Home to reset the view. The door and lamp buttons work independently. Escape returns to the same walking pose.

The static export includes both GLBs in `public/demos/garage/`. The source and adaptation credit is in [credits.txt](../../public/demos/garage/credits.txt). Only for rebuilding the assets, run `node scripts/studio/murcielago.mjs <path-to-original.glb>` from the repository root with the credited Objaverse file. The exporter checks the model ID and creates both levels of detail. The source file stays out of the site.

The exporter needs Node with native TypeScript support. It shares axle positions, tyre sizes and track widths with the renderer through `app/demos/car-fit.ts`. The 2,665 mm wheelbase sets the scale for the [factory coupe dimensions](https://www.lamborghiniclubwest.com/la_press_kit06.pdf#page=23).

The offline helper `lp640.mjs` repairs normals and builds the wheels and window seals. `coachwork.mjs` cuts the bumper skins and constructs the replacements, sills, ducts and exhaust from curves in source model units. The positive Z axis points forward. The renderer restores the scale at load time and uses the same coordinates for the grille and seams. The gallery lighting in `app/demos/reflection.ts` is generated locally and shared by the finishes. After exporting, check reflections along the hood, the opening beside the left rear wheel, the closed right recess, the tread plates under both doors and the central exhaust from several angles.

The node tests check the walkway, body and tyre proportions in both exported meshes, and clearance through 21 door poses. The gallery Chrome test checks selection with a raised project, state on the elevator ride and refresh, simulated network failures and touch controls.
