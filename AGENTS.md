# Mixtape - AGENTS.md

## Overview
Personal 3D interactive website for Yaroslav Pavlov.

## Tech Stack
- Vite, TypeScript, and Three.js.

## Development Commands
- Build: `yarn build`
- Type check: `yarn tsc`

## Architecture
- `src/main.ts` is the browser entrypoint
- `MixtapeApp` only coordinates the main components
- Long-lived components extend `LifetimeEntity`
- Use `start`, `update`, and `dispose` for lifecycle work
- Components own and clean up the resources they create
- Dispose rendering first to stop frame updates safely
- Dispose late async results instead of attaching them
