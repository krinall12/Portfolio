<div align="center">
 
# Krinal Khakharia | Developer Portfolio
 
**A scroll-driven 3D portfolio. The camera flies down a low-poly Kamloops river valley as you move through each chapter.**
 
[![Live site](https://img.shields.io/badge/live-krinall12.github.io%2FPortfolio-2f7e79?style=for-the-badge)](https://krinall12.github.io/Portfolio/)
![Three.js](https://img.shields.io/badge/Three.js-WebGL-17333a?style=for-the-badge)
![HTML CSS JavaScript](https://img.shields.io/badge/HTML%20%C2%B7%20CSS%20%C2%B7%20JavaScript-no%20build%20step-c66a42?style=for-the-badge)
 
<img src="assets/banner.gif" alt="Animated banner: Krinal Khakharia, Computing Science student, building web development, data stories, test-driven code and careful debugging" width="840">
 
</div>
 
---
 
## What's inside
 
| Chapter | What you'll find |
| --- | --- |
| **Intro** | Name, short pitch, "Open to co-op and summer roles", links to Projects and Contact |
| **About** | Computing Science student at Thompson Rivers University, Vice President of the TRUSU Data Science Club |
| **Skills** | A revolving globe of four disciplines: Web, Data, Engineering and Design |
| **Journey** | Timeline from 2021 to the expected April 2028 graduation |
| **Research** | Gender Bias in Hiring AI, AI in Software Engineering, and certificates |
| **Projects** | Tripmate Travel Agency, Formula 1 World Championship BI, Temperature Converter and TDD Suite, Gender Bias in Hiring AI, and this portfolio |
| **Contact** | Email, LinkedIn, GitHub and location |
 
## How it works
 
<img src="assets/how-it-works.gif" alt="Diagram: you scroll, the page finds your chapter, the camera eases to a keyframe, WebGL redraws the valley" width="840">
 
- **One WebGL scene behind the whole page.** A fixed canvas draws a low-poly valley with a winding river, instanced trees, drifting clouds, fireflies and a bright sun. Everything is generated in code, with no 3D models or images to download.
- **Scroll controls the camera.** Each chapter has a camera keyframe (position, height, sideways offset, yaw and pitch). The page works out which chapter you are in and eases the camera between keyframes.
- **Cursor interaction.** Fireflies near your pointer glow brighter, and the camera leans slightly toward where you point.
- **Looping motion.** The river shimmers, clouds drift, fireflies float, and the skills globe keeps revolving.
- **Content on glass.** Cards sit on frosted panels so the scene stays visible behind the text.
- **Fallbacks.** If WebGL is unavailable the page shows a plain gradient sky and still works. Visitors who prefer reduced motion skip the intro.
 
## Tech stack
 
<img src="assets/skills.gif" alt="Animated skills: Web, Data, Engineering and Design toolkits" width="840">
 
- HTML5, CSS3 and vanilla JavaScript. There is no framework and no build step.
- [Three.js](https://threejs.org/) (bundled as `three.min.js`) for the 3D scene, with custom GLSL shaders for the water, sky and fireflies.
- Google Fonts: Instrument Serif, Hanken Grotesk and JetBrains Mono.
- Hosted on GitHub Pages.
 
## Run it locally
 
```bash
git clone https://github.com/krinall12/Portfolio.git
cd Portfolio/docs
```
 
Then either open `index.html` in your browser, or serve it:
 
```bash
python -m http.server 8000
# visit http://localhost:8000
```
 
An internet connection is needed for the web fonts. Everything else is local.
 
## Project structure
 
```
Portfolio/
├── docs/                 # the site (served by GitHub Pages)
│   ├── index.html        # all content and structure
│   ├── style.css         # theme tokens, layout, animations
│   ├── script.js         # 3D scene, scroll camera, intro
│   └── three.min.js      # Three.js
├── assets/               # README images and GIFs
└── README.md
```
 
## Make it your own
 
| To change | Where |
| --- | --- |
| Text, links and projects | `docs/index.html` |
| Colours and fonts | the `:root` block at the top of `docs/style.css` |
| Camera path through the valley | the `K` keyframe list in `docs/script.js` |
| Shape of the valley and river | the `valley()` and `height()` functions in `docs/script.js` |
| Intro length | `T_TOTAL` in `docs/script.js` |
 
## Deploy
 
1. Push to GitHub.
2. Open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, select `main` and the `/docs` folder, then save.
4. The site appears at `https://<your-username>.github.io/Portfolio/`.
 
## Connect
 
- Email: [khakhariakrinal1255@gmail.com](mailto:khakhariakrinal1255@gmail.com)
- LinkedIn: [linkedin.com/in/krinal-khakharia](https://www.linkedin.com/in/krinal-khakharia/)
- GitHub: [github.com/krinall12](https://github.com/krinall12)
 
I'm looking for co-op and summer roles in web development, cybersecurity and technical analysis.
 
<sub>© Krinal Khakharia · Kamloops, BC, Canada</sub>
 
