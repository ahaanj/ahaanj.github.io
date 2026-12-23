# Ahaan Jacob
Open **Ahaan Jacob.html** for a self-contained snapshot that includes both the portfolio and Gameroom. The editable Next.js site is in this folder.

Use Node 24 and run `npm ci`, then `npm run dev`. Edit the entries and contact links in `app/content.ts` and the introduction in `app/page.tsx`.

Run `npm run build` to generate the static site in `out`. Run `npm run preview` to serve that directory. Push to `main` to publish the static build to [ahaanjacob.com](https://ahaanjacob.com) through GitHub Pages. The standalone snapshot is separate from the build.

## Rooftop Hoops

Choose **Gameroom** in the navigation and select the live preview or **Play basketball** for a continuous session. The court stays open between shots. **Exit game** or Escape returns you to the game menu. Both entry points share the same best streak in your browser.

Drag the ball up and right to reveal the full rooftop court. The direction sets the angle and the distance sets the power. White dots trace the shot up to its first impact or a basket. Release to shoot. The portfolio fades back in after the ball returns and rests briefly. A basket changes the next starting position and lights up a window. Three consecutive baskets earn a shooting star with motion enabled.

Use Tab to focus the ball. Left and right adjust the launch angle and up and down change power. Space or Enter shoots. Select **Exit game** or press Escape to leave the court at any point, even during a shot.

Your streak and best score appear briefly after each shot. Hover over the ball or focus it with Tab to see them again.

Move the pointer to leave a cyan pixel trail. Hover over the buildings and the trail disappears while the windows light up yellow. Click or tap the miniature Batman sprite to jump to a neighboring roof or climb a skyscraper. He occasionally sets off on his own. Select AJ to replay the landing page's pixel reveal. Press Escape to skip the animation. With reduced motion enabled, all text appears immediately and the character moves only when selected and lands instantly.

## Skyline Sprint

Choose **Gameroom → Play parkour**. Reach the checkered flag on roof 15. The clock starts with your first move. Each fall adds two seconds and returns you to a rooftop checkpoint. Collect up to 14 gold gems along the way.

Move with A and D or the left and right arrows. Jump with Space. Jump toward the cyan side of a tall tower, then hold Space, W or the up arrow to climb. On touchscreens use the arrows and hold the Jump button to climb. P pauses the run and Escape returns to Gameroom.

The two games live in `public/court.js` and `public/parkour.js`. They share the sprite adapted from the supplied character reference in `public/sprite.js`. The browser saves the theme, best streak and fastest run locally. No game data is sent to a server.
