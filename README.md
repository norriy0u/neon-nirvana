# 🧘 Neon Nirvana

A cyberpunk meditation experience that fuses ancient tantric concepts with futuristic digital aesthetics. Connect with your digital self by activating glowing 3D chakras along a neon wireframe body, while listening to procedurally generated binaural beats and reading AI-generated cyber-mantras.

## Features

- **3D Cyberpunk Body:** A floating, geometric wireframe humanoid built with Three.js, set against a deep perspective grid and drifting neon Sanskrit glyphs.
- **Interactive Chakras:** 7 interactive chakra spheres. Click any sphere to activate it and see its energy burst, pulsing glow, and detailed information.
- **Binaural Audio Engine:** Custom Web Audio API implementation that generates mathematically precise binaural beats for each chakra (e.g., 256Hz left / 264Hz right for an 8Hz Theta wave at the Root Chakra).
- **Session Recording:** Built-in `MediaRecorder` that captures the audio stream directly from the Web Audio API, allowing you to download your meditation session as an OGG file.
- **Auto Journey Mode:** Sit back and click "Begin Full Journey" to automatically progress through all 7 chakras in sequence, culminating in a white-out enlightenment flash.
- **Cyber-Mantras:** Typewriter-style AI-generated mantras that blend traditional Sanskrit with coding and network metaphors.
- **Chakra Profile:** Your browser's `localStorage` tracks how many times you've focused on each chakra, visualizing it in a neon bar chart.

## Tech Stack

- HTML5 / CSS3 (Perspective Grids, Keyframe Animations, Glassmorphism UI)
- Vanilla JavaScript (ES Modules)
- [Three.js](https://threejs.org/) (Lines, SphereGeometry, SpriteMaterial, Raycaster, OrbitControls)
- [GSAP](https://gsap.com/) for smooth emissive and scale animations
- Web Audio API (StereoPannerNode, OscillatorNode, GainNode)
- MediaRecorder API for audio capture
- [Vite](https://vitejs.dev/) for development and building

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v16 or higher)

### Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```
4. Open the provided local URL in your browser.

## How to Meditate

1. Ensure your volume is up (headphones are heavily recommended for the binaural beat effect).
2. Click **"ॐ Unmute"** in the top left.
3. Click on a glowing chakra sphere on the wireframe body to focus on it. Breathe in sync with the pulsing circle overlay.
4. Read the cyberpunk mantra at the bottom of the screen.
5. Click **"⏺️ Record Session"** if you wish to save the audio of your meditation.

## License

MIT
