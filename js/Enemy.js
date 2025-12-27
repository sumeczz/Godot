class Enemy {
    constructor(x, y, player, waveNumber) {
        this.x = x;
        this.y = y;
        this.player = player;
        
        // Statistiky škálované podle vlny
        const waveScale = 1 + (waveNumber - 1) * 0.2;
        
        this.baseSpeed = 80;
        this.speed = this.baseSpeed * waveScale;
        this.radius = 12 + waveNumber * 0.5;
        this.baseHealth = 20;
        this.health = this.baseHealth * waveScale;
        this.maxHealth = this.health;
        this.damage = 10 * waveScale;
        this.coinValue = Utils.randomInt(1, 3) * waveNumber;
        
        // AI
        this.vx = 0;
        this.vy = 0;
        this.wanderAngle = Utils.random(0, Math.PI * 2);
        this.wanderTimer = 0;
        
        // Animace
        this.color = '#FF4444';
        this.shadowColor = 'rgba(255, 68, 68, 0.5)';
        this.hurtTimer = 0;
    }
    
    update(deltaTime) {
        const dx = this.player.x - this.x;
        const dy = this.player.y - this.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        // Základní AI: jdi za hráčem
        if (distance > 0) {
            this.vx = (dx / distance) * this.speed;
            this.vy = (dy / distance) * this.speed;
            
            // Přidej trochu náhodného pohybu pro přirozenější chování
            this.wanderTimer += deltaTime;
            if (this.wanderTimer > 1000) {
                this.wanderAngle = Utils.random(0, Math.PI * 2);
                this.wanderTimer = 0;
            }
            
            const wanderStrength = 0.3;
            this.vx += Math.cos(this.wanderAngle) * this.speed * wanderStrength;
            this.vy += Math.sin(this.wanderAngle) * this.speed * wanderStrength;
        }
        
        // Aktualizuj pozici
        this.x += this.vx * deltaTime;
        this.y += this.vy * deltaTime;
        
        // Udrž v canvasu
        this.x = Utils.clamp(this.x, this.radius, 800 - this.radius);
        this.y = Utils.clamp(this.y, this.radius, 600 - this.radius);
        
        // Aktualizuj timer zranění
        if (this.hurtTimer > 0) {
            this.hurtTimer -= deltaTime;
        }
    }
    
    takeDamage(amount) {
        this.health -= amount;
        this.hurtTimer = 200; // 200ms efekt zranění
        
        return this.health <= 0;
    }
    
    draw(ctx) {
        // Stín
        ctx.beginPath();
        ctx.arc(this.x, this.y + 2, this.radius + 1, 0, Math.PI * 2);
        ctx.fillStyle = this.shadowColor;
        ctx.fill();
        
        // Efekt zranění
        let color = this.color;
        if (this.hurtTimer > 0) {
            const intensity = this.hurtTimer / 200;
            color = `rgb(255, ${Math.floor(68 + 187 * intensity)}, ${Math.floor(68 + 187 * intensity)})`;
        }
        
        // Tělo
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
        
        // Oči (směřující k hráči)
        const eyeOffset = this.radius * 0.5;
        const angleToPlayer = Utils.angleBetween(this.x, this.y, this.player.x, this.player.y);
        const eyeX = this.x + Math.cos(angleToPlayer) * eyeOffset;
        const eyeY = this.y + Math.sin(angleToPlayer) * eyeOffset;
        
        ctx.beginPath();
        ctx.arc(eyeX, eyeY, this.radius * 0.4, 0, Math.PI * 2);
        ctx.fillStyle = 'white';
        ctx.fill();
        
        // Zorničky
        ctx.beginPath();
        ctx.arc(eyeX, eyeY, this.radius * 0.2, 0, Math.PI * 2);
        ctx.fillStyle = 'black';
        ctx.fill();
        
        // Health bar
        if (this.health < this.maxHealth) {
            const barWidth = this.radius * 2;
            const barHeight = 4;
            const barX = this.x - barWidth / 2;
            const barY = this.y - this.radius - 10;
            const healthPercent = this.health / this.maxHealth;
            
            // Pozadí health baru
            ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
            ctx.fillRect(barX, barY, barWidth, barHeight);
            
            // Health bar
            ctx.fillStyle = healthPercent > 0.5 ? '#00FF00' : 
                           healthPercent > 0.25 ? '#FFFF00' : '#FF0000';
            ctx.fillRect(barX, barY, barWidth * healthPercent, barHeight);
            
            // Ohraničení
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
            ctx.lineWidth = 1;
            ctx.strokeRect(barX, barY, barWidth, barHeight);
        }
    }
}