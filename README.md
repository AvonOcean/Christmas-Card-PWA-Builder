# Christmas Card Studio (iPad PWA)

A warm, animated storybook Christmas card creator designed as a Progressive Web App (PWA) for iPad.

## Features
- **Custom iPad Home Screen Icon** (`apple-touch-icon.png`, `icon-192.png`, `icon-512.png`)
- **Simple Single-Button Welcome Screen** ("Create a New Christmas Card")
- **8 Illustrated Storybook Themes**: Christmas Tree, Santa Claus, Reindeer, Puppies, Cats, Snowman, Cozy Fireplace, and Winter Village
- **Elegant Calligraphic Stationery**: Optional *To* & *From* lines, refined writing typography, and one-tap greeting inspiration
- **Festive Animations**: Layered falling snow, drifting twinkling stars, shooting stars, and floating golden sparkles
- **Recipient Envelope Reveal**: Crimson & gold wax-sealed envelope that taps open to reveal the full illuminated card (available in both **Recipient Preview** and when the recipient opens their link)
- **Gentle Offline Holiday Music Toggle**: Built-in Web Audio API music-box melody (*Silent Night*) with zero external audio files
- **Easy Email Delivery**: Pre-fills the iPad Mail app with the recipient's email address, subject, and a private link to open the animated card—no accounts, backend, or server required

---

## How to Host on GitHub Pages

1. **Create a new GitHub repository** (for example, `christmas-cards`) and make it **Public** (required for free GitHub Pages).
2. **Upload all files from this folder** into the root of your repository, keeping the folder structure intact:
   - `index.html`
   - `manifest.json`
   - `sw.js`
   - `css/styles.css`
   - `js/animations.js`
   - `js/app.js`
   - `js/music.js`
   - `assets/icons/...`
   - `assets/themes/...`
3. In your GitHub repository, go to **Settings → Pages**.
4. Under **Build and deployment → Source**, choose **Deploy from a branch**.
5. Select **Branch: `main`** and folder **`/ (root)`**, then click **Save**.
6. Wait ~1–2 minutes and GitHub will display your live site URL:
   `https://<your-github-username>.github.io/<your-repo-name>/`

---

## How to Install on Your iPad Home Screen

1. Open **Safari** on your iPad and visit your GitHub Pages URL.
2. Tap the **Share** button (the square with an upward arrow in the top toolbar).
3. Scroll down and tap **Add to Home Screen**.
4. Confirm the name (**Christmas Cards**) and tap **Add**.
5. The custom festive envelope-and-tree icon now appears on your iPad Home Screen and launches full-screen like a native iPad app!

---

## How Sending & Receiving Works

- When you enter your recipient's email and tap **Send Christmas Card**, your iPad's Mail app opens pre-addressed with a festive message and a direct link to the card (`https://.../?c=...`).
- Your personalized message, names, and chosen theme are encoded safely right inside the link—so it works 100% statically on GitHub Pages with no database or server!
- When the recipient taps the link on any iPad, iPhone, Android phone, or computer, they go straight to their sealed crimson-and-gold envelope and tap to reveal their animated Christmas card.
