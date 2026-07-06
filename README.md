# Cole's Desk — Interactive 3D Portfolio

Cole's Desk turns a personal portfolio into a warmly lit, interactive 3D workspace. The desk itself is the navigation: focus the monitor to explore projects and a mock desktop, open the phone for contact and background information, or pick up the Rubik's Cube for a complete puzzle workspace.

## Features

- Procedurally modeled 3D desk and room with lighting, shadows, camera choreography, and mouse parallax
- Monitor-based desktop with draggable windows, a project explorer, resume preview and download, and a photo gallery
- Phone-based contact and biography interface
- Stateful Rubik's Cube with shuffling, face-relative controls, undo/redo, timing, move counting, and solved-state detection
- Draggable basketball stress ball and interactive desk objects
- Coordinated startup loading and transitions between the scene and DOM-based interfaces

## Technology

- React 19 and Vite 8
- Three.js, React Three Fiber, and Drei
- Framer Motion
- Zustand
- Tailwind CSS 4 and hand-authored CSS

## Local development

Node.js 22 is required; the repository pins Node 22.16.0 in `.node-version`.

```bash
npm ci
npm run dev
```

Vite prints the local development URL after startup.

## Quality and production commands

```bash
npm run lint
npm run build
npm run preview
```

The production build is written to `dist/`. The main JavaScript bundle is intentionally substantial because the initial experience includes a detailed WebGL scene; Vite may report a non-fatal large-chunk warning.

## Project structure

```text
public/
  assets/                 Static photos, project images, wallpaper, and resume files
src/
  components/monitor/     Mock desktop and project browser
  components/overlays/    Focused phone and Rubik's Cube interfaces
  components/rubiks/      Integrated cube implementation
  components/scene/       Room, desk, objects, and 3D interactions
  data/                   Portfolio content and external links
  state/                  Shared Zustand interaction state
  App.jsx                 Startup and experience orchestration
  App.css                 Scene-aligned interface and transition styling
```

## Deployment

The site is a client-only static Vite application. For Cloudflare Pages, connect the Git repository and use:

- Production branch: `main`
- Framework preset: React (Vite)
- Build command: `npm run build`
- Build output directory: `dist`
- Root directory: repository root
- Environment variables: none

The application expects to be hosted at the domain root because static assets use root-relative paths such as `/assets/...`.

## Browser and performance notes

The primary composition is tuned for 1920×1080 and includes responsive behavior for narrower viewports. Firefox and Chromium should both be tested after production deployment. Gallery thumbnails load as a lightweight set; full-resolution images are fetched only when opened.

## Author

Created by [Cole Lutz](https://github.com/colejlutz). Connect on [LinkedIn](https://www.linkedin.com/in/colejlutz).

## License

No license is currently included. All rights are reserved unless a license is added.
