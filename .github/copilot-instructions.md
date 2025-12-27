# Copilot Instructions: Vampire Survivors Clone

## Project Overview
A browser-based Vampire Survivors-style game built with vanilla JavaScript and HTML5 Canvas. The game features waves of enemies, automatic player attacks, upgrades, and progression systems. The codebase prioritizes modular architecture with clear separation of concerns across specialized classes.

## Architecture

### Core Structure
- **Canvas-based 2D engine**: All rendering uses HTML5 Canvas (no graphics libraries)
- **Entity-Component model**: Player, Enemy, Bullet, Coin, Upgrade are independent classes with collision detection
- **Game loop**: `requestAnimationFrame` drives update/render cycle with state management (running, paused, gameover)
- **Separation of concerns**: Game.js orchestrates, InputHandler.js manages input, UI.js manages HUD/screens

### Key Files & Responsibilities
- [Game.js](js/Game.js) - Core loop, entity management, wave system, collision detection
- [Player.js](js/Player.js) - Character state, movement with friction, HP, auto-attack circle
- [Enemy.js](js/Enemy.js) - AI pathfinding to player, collision damage, coin drops
- [InputHandler.js](js/InputHandler.js) - Keyboard input (WASD/arrows, P=pause, R=restart)
- [UI.js](js/UI.js) - HUD rendering, menus, high score persistence to LocalStorage
- [utils.js](js/utils.js) - Shared utilities (circle collision, distance, random)

## Critical Patterns

### Entity Lifecycle
1. Entities are created and added to arrays in Game.js (enemies[], bullets[], coins[])
2. Update phase: Entity.update(deltaTime) modifies position/state
3. Render phase: Entity.draw(ctx) uses canvas drawing
4. Cleanup: Entities with HP ≤ 0 or off-canvas are spliced from arrays

**Example**: Enemy dies → generates Coin → UI updates score

### Collision System
- Circle-to-circle collision only (`checkCollision(entity1, entity2)` in utils.js)
- All game objects are circular (defined by radius property)
- Check collisions between: Player↔Enemy, Bullet↔Enemy, Player↔Coin
- No physics engine; resolve collisions via state changes (damage, removal)

### Upgrade Mechanics
- Wave completion triggers upgrade selection menu
- Three random options from upgrade pool (damage, fire rate, bullet count, speed, max HP, coin drop chance)
- Upgrades store cumulative values on Player object (damageMultiplier, fireRate, etc.)
- **Critical**: Upgrades persist across waves; design scaling to avoid softlocks

### Wave System
- Starts wave 1 with base enemy count
- Each wave increments: enemy count +2, enemy speed +10%, spawn duration reduced
- Wave completes when all enemies killed
- Pause for upgrades before next wave
- Difficulty scales continuously; tune spawn parameters in Game.js constants

### Win Conditions & Progression
- **Endless mode** (current): No hard end; game continues until player dies
- **Future options**: Wave limit (e.g., survive wave 20), time-based challenges (survive 10 minutes), boss waves
- **Difficulty curve**: Design upgrades to pace player power vs enemy scaling; avoid softlocks by wave 10-15
- **Scaling guidance**: If enemy damage/health grows faster than player upgrades, game becomes unwinnable

## Development Workflow

### Setup & Running
1. Open index.html in a modern browser (Chrome, Firefox, Safari, Edge)
2. No build process required; changes in js/ files apply immediately on refresh
3. Check browser console (`F12`) for errors/debugging

### Adding Features
1. **New entity type**: Create `js/EntityName.js` class with `update(dt)` and `draw(ctx)` methods
2. **New game state**: Add to Game.js state machine; handle in update/render
3. **New upgrade**: Add option to Upgrade.js pool; define effect in Player.js
4. **New mechanic**: Implement in appropriate module; call from Game.js update phase

### Testing
- Manual: Vary `ENEMY_COUNT`, `WAVE_DIFFICULTY_SCALE` to stress-test collision/render
- Performance: Monitor enemy count where frame rate drops; optimize draw calls if needed
- Waves: Verify upgrade persistence doesn't break damage/health scaling

## Conventions

### Naming & Constants
- Game parameters are uppercase constants at top of class (e.g., `PLAYER_SPEED`, `ENEMY_SIZE`)
- Entity properties: position as {x, y}, velocity as {vx, vy}, visual size as radius
- Private helpers prefixed with underscore (e.g., `_checkWaveComplete()`)

### LocalStorage
- High score stored as `key: 'highScore'` in UI.js
- Persists across sessions; clear via browser dev tools if needed

### Canvas Drawing Order
- Background (clear canvas)
- Coins (drawn first, lowest priority)
- Bullets
- Enemies
- Player (drawn last, highest priority)
- UI overlay (HUD, text)

## External Constraints
- **No external dependencies** - Vanilla JS only (no frameworks, libraries, build tools)
- **Browser compatibility** - Modern browsers with ES6+ support required
- **Graphics approach** - Shape-based only (circles, rectangles via Canvas drawing calls); no sprite sheets or asset files
- **Performance targets** - Maintain 60 FPS with thousands of entities; optimize render calls, use spatial partitioning if entity count exceeds ~500
- **Mobile support** - Future enhancement via InputHandler extension; currently keyboard-only (WASD, arrows, P, R)

## Common Pitfalls
- Forgetting to remove entities from arrays after deletion → memory leak + physics errors
- Collision checks between same entity type (e.g., Bullet↔Bullet) → unneeded CPU
- Wave difficulty scaling too aggressively → unwinnable situations by wave 5-10
- Canvas context state (fillStyle, lineWidth) bleeding between draws → color/size mismatches
- Drawing thousands of circles without batching → frame rate drops; use quad-trees or spatial hashing for collision pruning
- Skipping bounds checks before drawing off-canvas → unnecessary render calls kill performance

## Questions for AI Agents
When implementing new code:
- Does this entity follow the update(dt)/draw(ctx) pattern?
- Is collision detection circle-based with proper radius handling?
- Will this scale to 1000+ entities while maintaining 60 FPS? (Check: entity array splicing, collision pruning, draw calls)
- Does this persist correctly across wave/pause/resume cycles?
- For visual changes: Are we using Canvas drawing only (no DOM changes)?
