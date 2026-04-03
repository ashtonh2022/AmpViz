# Visualization Style Inspiration

## The Big Categories

### 1. Geometry & Mesh Deformation
What the wireframe terrain already does, but the surface is barely scratched.

- **Reactive spheres** — icosphere where each vertex displaces by its corresponding frequency bin. Low freqs push the core, highs push the spines. Section changes morph between sphere/torus/cube via lerp.
- **Ribbon/trail systems** — extruded curves that follow pitch contour, thicken with energy, twist with spectral centroid. Think audio waveform in 3D space.
- **Voronoi fracture** — mesh that shatters on beat hits, reassembles during sustains. Shard count driven by rhythm density.
- **Terrain variants** — the wireframe terrain could become solid with displacement maps, or radial (circular terrain viewed from above), or cylindrical (wrapping around a tunnel).

### 2. Particle Systems
This is where TouchDesigner really shines, and Three.js can do it well with instanced meshes or GPU compute (via `THREE.Points` or custom shaders).

- **Particle fields** — thousands of points in 3D space. Gravity = bass energy, turbulence = spectral flux, emission rate = onset density. Beat hits cause explosions. Climax = supernova burst.
- **Flocking/swarm** — particles with boid-like rules where the "attraction center" moves with pitch, speed scales with energy, and scatter radius maps to spectral centroid.
- **Particle trails** — each particle leaves a fading trail. Trail length = beat phase, color = spectral centroid mapped to a palette.
- **Audio-reactive rain/snow/embers** — directional particles where density, speed, and size all respond to different bands.

### 3. Shader-Driven (Fragment Shader / Raymarching)
This is where the most visually stunning stuff lives. Full-screen GLSL shaders that compute every pixel.

- **Raymarched SDFs** — signed distance fields render impossible geometry: infinite tunnels, fractal landscapes, morphing blobs. Map audio to SDF parameters (blob count, twist amount, repetition period). This is what produces those "flying through an alien cathedral" visuals.
- **Fractal zoom** — Mandelbrot/Julia sets where the `c` parameter orbits based on spectral centroid + pitch. Zoom speed = energy. Color cycle = beat phase.
- **Reaction-diffusion** — chemical simulation patterns (Turing patterns) where feed/kill rates map to bass/treble. Produces organic, biological-looking textures.
- **Kaleidoscopic reflection** — render a simple scene, then apply kaleidoscope symmetry in a shader pass. Fold count changes with section, rotation speed with BPM.
- **Fluid simulation** — Navier-Stokes on GPU. Inject velocity impulses on beats, dye color from spectral centroid, viscosity from rhythm density.

### 4. Generative Geometry
Procedural structures built from rules.

- **L-systems / fractal trees** — branches grow on beats, thickness = energy, branching angle = spectral centroid. Section change = new growth direction.
- **Sacred geometry** — rotating, nested polyhedra (Metatron's cube, flower of life). Rotation rates per shape driven by different frequency bands. Scale pulses with beat.
- **Impossible architecture** — Escher-like recursive structures via instanced geometry. Camera path follows pitch contour.
- **Crystal growth** — voxel-based crystalline structures that accumulate on beats and dissolve during quiet passages.

### 5. Line Art & Vector Aesthetics
Clean, graphic, high-contrast.

- **Oscilloscope art** — Lissajous figures from stereo waveform data. Classic demoscene look.
- **Polar frequency plots** — spectrum drawn as a radial shape. Different section types use different symmetry orders.
- **Spirograph / harmonograph** — parametric curves where the frequency ratios come from actual audio frequencies.
- **Waveform ribbon** — the raw waveform extruded along a path, colored by band energy.

### 6. Abstract / Ambient
Slow, atmospheric, mood-driven.

- **Nebula / volumetric clouds** — 3D noise fields rendered as volume, density modulated by energy, color by centroid. Slow drift, punctuated by beat flashes.
- **Aurora borealis** — layered noise curtains with undulation speed mapped to mid-band energy, color shifts on section changes.
- **Ink diffusion** — simulate ink dropping into water. Drop points = beat onsets, color = section-dependent palette, spread rate = energy.
- **Light pillars / god rays** — volumetric light beams that pulse with bass, sway with pitch contour.

---

## What Makes the Biggest Visual Impact

Given the analysis data available (7 frequency bands, spectral centroid, flux, ZCR, pitch, beat phase, section changes, climax detection, rhythm density, pitch contour), the highest-payoff directions are:

1. **Raymarched SDFs** — they look the most "impossible" and every parameter maps cleanly to audio. One good shader can produce dozens of looks by varying the distance function.

2. **GPU particle systems** — the sheer density creates visceral impact. Rhythm density and onset data are perfect for controlling emission/behavior.

3. **Post-processing stack** — bloom, chromatic aberration, and feedback (rendering the previous frame back into the scene with slight zoom) transform even simple geometry into something cinematic. This is half of what makes TouchDesigner patches look good.

4. **Fluid simulation** — nothing else responds to music as organically. Beat = impulse, pitch = color injection point, energy = viscosity.

---

## Research References

Watching videos will give a much better sense of what resonates than reading descriptions. Search terms for YouTube:

- **"Three.js audio visualizer"** — closest to the AmpViz stack, shows what's achievable
- **"raymarching audio reactive"** — the SDF/tunnel/fractal stuff
- **"TouchDesigner audio reactive"** — the gold standard for inspiration (same concepts, different tool)
- **"GLSL shader audio visualizer"** — fragment shader approaches (fluid, fractals, kaleidoscopes)
- **"three.js particles music"** — particle fields, swarms, explosions
- **"demoscene visual music"** — old-school but wild creativity with minimal geometry

Also worth checking out:

- **Shadertoy** (shadertoy.com) — search "audio" for interactive shader demos you can run in-browser. Many have audio input. This is where the raymarching/fractal/fluid stuff lives.
- **Milkdrop / projectM** — classic Winamp visualizer, still the benchmark for "lots of presets, user picks what they like"
- **Electric Sheep** — fractal flame evolution, good reference for the generative/ambient category
