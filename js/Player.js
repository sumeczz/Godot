class Player {
    constructor(x, y) {
        // Základní vlastnosti
        this.x = x;
        this.y = y;
        this.vx = 0;
        this.vy = 0;
        this.radius = 15;
        
        // Statistiky
        this.maxHealth = 100;
        this.health = this.maxHealth;
        this.speed = 300;
        this.damage = 10;
        
        // Upgrady
        this.damageMultiplier = 1;
        this.fireRateMultiplier = 1;
        this.bulletCount = 1;
        this.speedMultiplier = 1;
        this.coinDropChance = 0.3;
        this.lifeSteal = 0;
        
        // Časovače
        this.lastFireTime = 0;
        this.fireCooldown = 500; // ms
        this.invulnerable = false;
        this.invulnerableTime = 0;
        
        // Animace
        this.color = '#4A90E2';
        this.shadowColor = 'rgba(74, 144, 226, 0.5)';
    }
    
    update(deltaTime, enemies) {
        // Aplikuj tření
        const friction = 0.9;
        this.vx *= friction;
        this.vy *= friction;
        
        // Aktualizuj pozici
        this.x += this.vx * deltaTime;
        this.y += this.vy * deltaTime;
        
        // Udrž hráče v canvasu
        this.x = Utils.clamp(this.x, this.radius, 800 - this.radius);
        this.y = Utils.clamp(this.y, this.radius, 600 - this.radius);
        
        // Automatický útok
        this.autoAttack(deltaTime, enemies);
        
        // Zpracuj nezranitelnost
        if (this.invulnerable) {
            this.invulnerableTime -= deltaTime;
            if (this.invulnerableTime <= 0) {
                this.invulnerable = false;
            }
        }
    }
    
    autoAttack(deltaTime, enemies) {
        const currentTime = Date.now();
        const actualCooldown = this.fireCooldown / this.fireRateMultiplier;
        
        if (currentTime - this.lastFireTime >= actualCooldown && enemies.length > 0) {
            // Najdi nejbližšího nepřítele
            let closestEnemy = null;
            let closestDistance = Infinity;
            
            for (const enemy of enemies) {
                const dist = Utils.distance(this.x, this.y, enemy.x, enemy.y);
                if (dist < closestDistance && dist < 300) { // Dosah útoků
                    closestDistance = dist;
                    closestEnemy = enemy;
                }
            }
            
            if (closestEnemy) {
                this.fireBullets(closestEnemy);
                this.lastFireTime = currentTime;
            }
        }
    }
    
    fireBullets(target) {
        const bullets = [];
        const baseAngle = Utils.angleBetween(this.x, this.y, target.x, target.y);
        
        // Vytvoři více střel podle bulletCount
        for (let i = 0; i < this.bulletCount; i++) {
            let angle = baseAngle;
            
            // Rozlož střely pokud jich je více
            if (this.bulletCount > 1) {
                const spread = Math.PI / 8; // Rozptyl
                const step = spread / (this.bulletCount - 1);
                angle = baseAngle - spread/2 + i * step;
            }
            
            bullets.push(new Bullet(
                this.x,
                this.y,
                Math.cos(angle),
                Math.sin(angle),
                this.damage * this.damageMultiplier,
                this
            ));
        }
        
        return bullets;
    }
    
    takeDamage(amount) {
        if (!this.invulnerable) {
            this.health -= amount;
            this.invulnerable = true;
            this.invulnerableTime = 1000; // 1 sekunda nezranitelnosti
            
            // Ošetření smrti
            if (this.health <= 0) {
                this.health = 0;
                return true; // Hráč zemřel
            }
        }
        return false;
    }
    
    heal(amount) {
        this.health = Math.min(this.health + amount, this.maxHealth);
    }
    
    applyUpgrade(upgrade) {
        switch (upgrade.type) {
            case 'damage':
                this.damageMultiplier *= upgrade.value;
                break;
            case 'fireRate':
                this.fireRateMultiplier *= upgrade.value;
                break;
            case 'bulletCount':
                this.bulletCount += upgrade.value;
                break;
            case 'speed':
                this.speedMultiplier *= upgrade.value;
                break;
            case 'maxHealth':
                this.maxHealth += upgrade.value;
                this.health += upgrade.value;
                break;
            case 'coinDropChance':
                this.coinDropChance += upgrade.value;
                break;
            case 'lifeSteal':
                this.lifeSteal += upgrade.value;
                break;
        }
    }
    
    draw(ctx) {
        // Stín
        ctx.beginPath();
        ctx.arc(this.x, this.y + 3, this.radius + 1, 0, Math.PI * 2);
        ctx.fillStyle = this.shadowColor;
        ctx.fill();
        
        // Hlavní tělo
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = this.color;
        ctx.fill();
        
        // Efekt nezranitelnosti
        if (this.invulnerable) {
            const pulse = Math.sin(Date.now() / 100) * 0.5 + 0.5;
            ctx.strokeStyle = `rgba(255, 255, 255, ${pulse})`;
            ctx.lineWidth = 2;
            ctx.stroke();
        }
        
        // Oči (pro orientaci)
        const eyeSize = this.radius * 0.4;
        const eyeX = this.x + this.radius * 0.4;
        const eyeY = this.y - this.radius * 0.3;
        
        ctx.beginPath();
        ctx.arc(eyeX, eyeY, eyeSize, 0, Math.PI * 2);
        ctx.fillStyle = 'white';
        ctx.fill();
        
        // Zorničky
        ctx.beginPath();
        ctx.arc(eyeX, eyeY, eyeSize * 0.5, 0, Math.PI * 2);
        ctx.fillStyle = 'black';
        ctx.fill();
    }
}