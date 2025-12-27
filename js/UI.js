class UI {
    constructor(game) {
        this.game = game;
        this.highScore = this.loadHighScore();
        this.updateHighScoreDisplay();
    }
    
    loadHighScore() {
        return parseInt(localStorage.getItem('vampireSurvivorsHighScore')) || 0;
    }
    
    saveHighScore(score) {
        if (score > this.highScore) {
            this.highScore = score;
            localStorage.setItem('vampireSurvivorsHighScore', score.toString());
            this.updateHighScoreDisplay();
            return true;
        }
        return false;
    }
    
    updateHighScoreDisplay() {
        const display = document.getElementById('highScoreDisplay');
        const finalDisplay = document.getElementById('finalHighScore');
        if (display) display.textContent = this.highScore;
        if (finalDisplay) finalDisplay.textContent = this.highScore;
    }
    
    showScreen(screenId) {
        // Skryj všechny obrazovky
        const screens = ['startScreen', 'gameOverScreen', 'upgradeScreen', 'pauseScreen'];
        screens.forEach(id => {
            const screen = document.getElementById(id);
            if (screen) screen.style.display = 'none';
        });
        
        // Zobraz požadovanou obrazovku
        const screen = document.getElementById(screenId);
        if (screen) screen.style.display = 'flex';
    }
    
    updateHUD(player, wave, enemies, coins, score) {
        // Wave
        document.getElementById('waveCount').textContent = wave;
        
        // Health
        const healthPercent = (player.health / player.maxHealth) * 100;
        document.getElementById('healthBar').style.width = `${healthPercent}%`;
        document.getElementById('healthText').textContent = 
            `${Math.floor(player.health)}/${player.maxHealth}`;
        
        // Coins
        document.getElementById('coinCount').textContent = coins;
        
        // Enemies
        document.getElementById('enemyCount').textContent = 
            `${enemies.length}/${this.game.enemiesPerWave}`;
        
        // Score
        document.getElementById('score').textContent = score;
    }
    
    showUpgradeScreen(wave, callback) {
        document.getElementById('completedWave').textContent = wave;
        
        const optionsContainer = document.getElementById('upgradeOptions');
        optionsContainer.innerHTML = '';
        
        const upgrades = Upgrade.getRandomUpgrades(3);
        this.currentUpgrades = upgrades;
        
        upgrades.forEach((upgrade, index) => {
            const element = Upgrade.createUpgradeElement(upgrade, index);
            element.addEventListener('click', () => {
                // Odstran výběr z ostatních karet
                document.querySelectorAll('.upgrade-card').forEach(card => {
                    card.classList.remove('selected');
                });
                // Označ vybranou kartu
                element.classList.add('selected');
                
                // Ulož vybraný upgrade
                this.selectedUpgrade = upgrade;
            });
            optionsContainer.appendChild(element);
        });
        
        // Reset výběru
        this.selectedUpgrade = null;
        
        // Nastav callback pro tlačítko
        const nextWaveButton = document.getElementById('nextWaveButton');
        const clickHandler = () => {
            if (this.selectedUpgrade && callback) {
                callback(this.selectedUpgrade);
                this.showScreen('game'); // Skryj upgrade screen
            } else {
                alert('Vyber upgrade před pokračováním!');
            }
        };
        
        // Odstran předchozí event listener
        nextWaveButton.replaceWith(nextWaveButton.cloneNode(true));
        const newButton = document.getElementById('nextWaveButton');
        newButton.addEventListener('click', clickHandler);
        
        this.showScreen('upgradeScreen');
    }
    
    showGameOverScreen(wave, score, coins) {
        document.getElementById('finalWave').textContent = wave;
        document.getElementById('finalScore').textContent = score;
        document.getElementById('finalCoins').textContent = coins;
        
        const newRecord = this.saveHighScore(score);
        if (newRecord) {
            const highScoreElement = document.getElementById('finalHighScore').parentElement;
            highScoreElement.innerHTML += '<br><span style="color: gold;">NOVÝ REKORD!</span>';
        }
        
        this.showScreen('gameOverScreen');
    }
    
    showStartScreen() {
        this.showScreen('startScreen');
    }
    
    showPauseScreen() {
        this.showScreen('pauseScreen');
    }
    
    hideAllScreens() {
        // Skryj všechny obrazovky (kromě HUD)
        const screens = ['startScreen', 'gameOverScreen', 'upgradeScreen', 'pauseScreen'];
        screens.forEach(id => {
            const screen = document.getElementById(id);
            if (screen) screen.style.display = 'none';
        });
    }
    
    setupEventListeners(game) {
        // Start button
        document.getElementById('startButton').addEventListener('click', () => {
            game.start();
        });
        
        // Restart button
        document.getElementById('restartButton').addEventListener('click', () => {
            game.restart();
        });
        
        // Resume button
        document.getElementById('resumeButton').addEventListener('click', () => {
            game.togglePause();
        });
        
        // Quit button
        document.getElementById('quitButton').addEventListener('click', () => {
            game.gameOver();
        });
    }
}