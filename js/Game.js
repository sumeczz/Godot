class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        
        // Velikost canvasu
        this.canvas.width = 800;
        this.canvas.height = 600;
        
        // Herní stavy
        this.state = 'start'; // start, playing, upgrade, gameover, paused
        this.lastTime = 0;
        this.deltaTime = 0;
        
        // Herní objekty
        this.player = null;
        this.enemies = [];
        this.bullets = [];
        this.coins = [];
        
        // Herní proměnné
        this.wave = 1;
        this.enemiesPerWave = 5;
        this.enemiesSpawned = 0;
        this.coinsCollected = 0;
        this.score = 0;
        this.waveComplete = false;
        
        // Konfigurace
        this.ENEMY_SPAWN_RATE = 500; // ms
        this.WAVE_DIFFICULTY_SCALE = 0.2;
        this.COIN_DROP_CHANCE = 0.3;
        this.MAX_ENEMIES_ON_SCREEN = 50;
        
        // Systémy
        this.input = new InputHandler();
        this.ui = new UI(this);
        this.ui.setupEventListeners(this);
        
        // Spuštění
        this.init();
    }
    
    init() {
        // Resetuj hru
        this.reset();
        
        // Nastav event listenery pro klávesy
        window.addEventListener('keydown', (e) => {
            if (e.key.toLowerCase() === 'p' && this.state === 'playing') {
                this.togglePause();
            }
            if (e.key.toLowerCase() === 'r' && (this.state === 'gameover' || this.state === 'playing')) {
                this.restart();
            }
        });
        
        // Spusť herní smyčku
        this.gameLoop();
    }
    
    reset() {
        this.player = new Player(this.canvas.width / 2, this.canvas.height / 2);
        this.enemies = [];
        this.bullets = [];
        this.coins = [];
        
        this.wave = 1;
        this.enemiesPerWave = 5;
        this.enemiesSpawned = 0;
        this.coinsCollected = 0;
        this.score = 0;
        this.waveComplete = false;
        
        this.input.clearKeys();
    }
    
    start() {
        this.state = 'playing';
        this.ui.hideAllScreens();
        this.spawnWave();
    }
    
    spawnWave() {
        this.enemiesSpawned = 0;
        this.waveComplete = false;
        
        // Uprav obtížnost podle vlny
        this.enemiesPerWave = 5 + Math.floor((this.wave - 1) * 1.5);
        
        // Spawn první várku nepřátel
        this.spawnEnemies(3);
        
        // Nastav interval spawnování
        if (this.spawnInterval) clearInterval(this.spawnInterval);
        this.spawnInterval = setInterval(() => {
            if (this.enemiesSpawned < this.enemiesPerWave && this.enemies.length < this.MAX_ENEMIES_ON_SCREEN) {
                this.spawnEnemies(1);
            }
            
            if (this.enemiesSpawned >= this.enemiesPerWave && this.enemies.length === 0) {
                this.completeWave();
            }
        }, this.ENEMY_SPAWN_RATE);
    }
    
    spawnEnemies(count) {
        for (let i = 0; i < count; i++) {
            if (this.enemiesSpawned >= this.enemiesPerWave) break;
            
            let x, y;
            const padding = 100;
            
            // Náhodná pozice mimo obrazovku
            const side = Math.floor(Math.random() * 4);
            switch (side) {
                case 0: // Top
                    x = Utils.random(padding, this.canvas.width - padding);
                    y = -padding;
                    break;
                case 1: // Right
                    x = this.canvas.width + padding;
                    y = Utils.random(padding, this.canvas.height - padding);
                    break;
                case 2: // Bottom
                    x = Utils.random(padding, this.canvas.width - padding);
                    y = this.canvas.height + padding;
                    break;
                case 3: // Left
                    x = -padding;
                    y = Utils.random(padding, this.canvas.height - padding);
                    break;
            }
            
            this.enemies.push(new Enemy(x, y, this.player, this.wave));
            this.enemiesSpawned++;
        }
    }
    
    completeWave() {
        if (this.waveComplete) return;
        
        this.waveComplete = true;
        clearInterval(this.spawnInterval);
        
        // Počkej chvíli před zobrazením upgradů
        setTimeout(() => {
            if (this.state === 'playing') {
                this.state = 'upgrade';
                this.ui.showUpgradeScreen(this.wave, (upgrade) => {
                    this.player.applyUpgrade(upgrade);
                    this.wave++;
                    this.state = 'playing';
                    this.spawnWave();
                });
            }
        }, 1000);
    }
    
    update(deltaTime) {
        if (this.state !== 'playing') return;
        
        // Vstup hráče
        const movement = this.input.getMovementVector();
        this.player.vx = movement.dx * this.player.speed * this.player.speedMultiplier;
        this.player.vy = movement.dy * this.player.speed * this.player.speedMultiplier;
        
        // Aktualizuj hráče
        this.player.update(deltaTime, this.enemies);
        
        // Aktualizuj nepřátele
        for (let i = this.enemies.length - 1; i >= 0; i--) {
            const enemy = this.enemies[i];
            enemy.update(deltaTime);
            
            // Kolize hráč-nepřítel
            if (Utils.checkCollision(this.player, enemy)) {
                const playerDied = this.player.takeDamage(enemy.damage);
                if (playerDied) {
                    this.gameOver();
                    return;
                }
            }
        }
        
        // Aktualizuj střely
        for (let i = this.bullets.length - 1; i >= 0; i--) {
            const bullet = this.bullets[i];
            const shouldRemove = bullet.update(deltaTime);
            
            if (shouldRemove) {
                this.bullets.splice(i, 1);
                continue;
            }
            
            // Kolize střela-nepřítel
            for (let j = this.enemies.length - 1; j >= 0; j--) {
                const enemy = this.enemies[j];
                if (Utils.checkCollision(bullet, enemy)) {
                    const enemyDied = enemy.takeDamage(bullet.damage);
                    
                    // Lifesteal
                    if (this.player.lifeSteal > 0) {
                        this.player.heal(bullet.damage * this.player.lifeSteal);
                    }
                    
                    if (enemyDied) {
                        // Drop mincí
                        if (Math.random() < this.player.coinDropChance) {
                            this.coins.push(new Coin(enemy.x, enemy.y, enemy.coinValue));
                        }
                        
                        // Přidej skóre
                        this.score += Math.floor(enemy.coinValue * 10 * this.wave);
                        
                        // Odstraň nepřítele
                        this.enemies.splice(j, 1);
                    }
                    
                    // Odstraň střelu
                    this.bullets.splice(i, 1);
                    break;
                }
            }
        }
        
        // Aktualizuj mince
        for (let i = this.coins.length - 1; i >= 0; i--) {
            const coin = this.coins[i];
            const shouldRemove = coin.update(deltaTime, this.player.x, this.player.y);
            
            // Kolize hráč-mince
            if (Utils.checkCollision(this.player, coin)) {
                this.coinsCollected += coin.collect();
                this.score += coin.value * 100;
            }
            
            if (shouldRemove || coin.collected) {
                this.coins.splice(i, 1);
            }
        }
        
        // Automatické útoky hráče
        const newBullets = this.player.fireBullets(
            this.enemies.length > 0 ? this.enemies[0] : { x: this.player.x + 100, y: this.player.y }
        );
        this.bullets.push(...newBullets);
        
        // Kontrola dokončení vlny
        if (this.enemies.length === 0 && this.enemiesSpawned >= this.enemiesPerWave) {
            this.completeWave();
        }
        
        // Aktualizuj UI
        this.ui.updateHUD(
            this.player,
            this.wave,
            this.enemies,
            this.coinsCollected,
            this.score
        );
    }
    
    render() {
        // Vyčisti canvas
        this.ctx.fillStyle = '#0a0a1a';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Nakresli mřížku na pozadí
        this.drawGrid();
        
        // Nakresli mince (nejprve, jako pozadí)
        for (const coin of this.coins) {
            coin.draw(this.ctx);
        }
        
        // Nakresli nepřátele
        for (const enemy of this.enemies) {
            enemy.draw(this.ctx);
        }
        
        // Nakresli střely
        for (const bullet of this.bullets) {
            bullet.draw(this.ctx);
        }
        
        // Nakresli hráče
        this.player.draw(this.ctx);
        
        // Vykreslení debug informací (volitelné)
        if (this.input.isKeyPressed('f1')) {
            this.drawDebugInfo();
        }
    }
    
    drawGrid() {
        const gridSize = 50;
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
        this.ctx.lineWidth = 1;
        
        // Vertikální čáry
        for (let x = 0; x < this.canvas.width; x += gridSize) {
            this.ctx.beginPath();
            this.ctx.moveTo(x, 0);
            this.ctx.lineTo(x, this.canvas.height);
            this.ctx.stroke();
        }
        
        // Horizontální čáry
        for (let y = 0; y < this.canvas.height; y += gridSize) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, y);
            this.ctx.lineTo(this.canvas.width, y);
            this.ctx.stroke();
        }
    }
    
    drawDebugInfo() {
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        this.ctx.fillRect(10, 10, 250, 180);
        
        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = '12px monospace';
        this.ctx.textAlign = 'left';
        
        const debugInfo = [
            `FPS: ${Math.round(1000 / this.deltaTime)}`,
            `Stav: ${this.state}`,
            `Vlna: ${this.wave}`,
            `Nepřátelé: ${this.enemies.length}/${this.enemiesPerWave}`,
            `Střely: ${this.bullets.length}`,
            `Mince: ${this.coins.length}`,
            `HP: ${this.player.health.toFixed(0)}/${this.player.maxHealth}`,
            `Poškození: x${this.player.damageMultiplier.toFixed(2)}`,
            `Rychlost palby: x${this.player.fireRateMultiplier.toFixed(2)}`,
            `Počet střel: ${this.player.bulletCount}`,
            `Rychlost: x${this.player.speedMultiplier.toFixed(2)}`
        ];
        
        debugInfo.forEach((line, i) => {
            this.ctx.fillText(line, 20, 30 + i * 14);
        });
    }
    
    gameLoop(timestamp = 0) {
        this.deltaTime = timestamp - this.lastTime;
        this.lastTime = timestamp;
        
        // Omezení deltaTime pro pád FPS
        if (this.deltaTime > 100) this.deltaTime = 100;
        
        // Aktualizace a vykreslení
        if (this.state === 'playing' || this.state === 'upgrade') {
            this.update(this.deltaTime / 1000); // Převod na sekundy
            this.render();
        }
        
        // Pokračuj ve smyčce
        requestAnimationFrame((ts) => this.gameLoop(ts));
    }
    
    togglePause() {
        if (this.state === 'playing') {
            this.state = 'paused';
            this.ui.showPauseScreen();
        } else if (this.state === 'paused') {
            this.state = 'playing';
            this.ui.hideAllScreens();
        }
    }
    
    gameOver() {
        this.state = 'gameover';
        this.ui.showGameOverScreen(this.wave, this.score, this.coinsCollected);
        
        // Zastav spawnování
        if (this.spawnInterval) {
            clearInterval(this.spawnInterval);
        }
    }
    
    restart() {
        this.reset();
        this.start();
    }
}