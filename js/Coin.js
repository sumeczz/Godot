class Coin {
    constructor(x, y, value) {
        this.x = x;
        this.y = y;
        this.value = value;
        this.radius = 8;
        this.speed = 150;
        this.collected = false;
        this.floatTimer = Utils.random(0, Math.PI * 2);
        this.floatSpeed = 2;
        this.floatHeight = 3;
        this.rotation = 0;
        this.rotationSpeed = Utils.random(2, 5);
        
        // Přitahování k hráči
        this.attracted = false;
        this.attractionSpeed = 300;
        
        // Animace
        this.collectionTimer = 0;
        this.collectionDuration = 300; // ms
    }
    
    update(deltaTime, playerX, playerY) {
        this.floatTimer += this.floatSpeed * deltaTime;
        this.rotation += this.rotationSpeed * deltaTime;
        
        // Přitažlivost k hráči, když je blízko
        const distanceToPlayer = Utils.distance(this.x, this.y, playerX, playerY);
        
        if (distanceToPlayer < 100 || this.attracted) {
            this.attracted = true;
            const dx = playerX - this.x;
            const dy = playerY - this.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            
            if (dist > 10) {
                this.x += (dx / dist) * this.attractionSpeed * deltaTime;
                this.y += (dy / dist) * this.attractionSpeed * deltaTime;
            }
        } else {
            // Plovoucí animace
            const floatY = Math.sin(this.floatTimer) * this.floatHeight * deltaTime;
            this.y += floatY;
        }
        
        // Animace sbírání
        if (this.collected) {
            this.collectionTimer += deltaTime;
            const progress = this.collectionTimer / this.collectionDuration;
            this.radius *= (1 - progress);
            
            return progress >= 1; // Mince by měla být odstraněna
        }
        
        return false;
    }
    
    collect() {
        if (!this.collected) {
            this.collected = true;
            return this.value;
        }
        return 0;
    }
    
    draw(ctx) {
        // Stín
        ctx.beginPath();
        ctx.arc(this.x, this.y + 2, this.radius + 1, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        ctx.fill();
        
        // Tělo mince
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rotation);
        
        // Gradient pro kovový vzhled
        const gradient = ctx.createRadialGradient(
            0, 0, 0,
            0, 0, this.radius
        );
        gradient.addColorStop(0, '#FFD700');
        gradient.addColorStop(0.7, '#FFA500');
        gradient.addColorStop(1, '#FF8C00');
        
        ctx.beginPath();
        ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = gradient;
        ctx.fill();
        
        // Okraj mince
        ctx.strokeStyle = '#FFE55C';
        ctx.lineWidth = 1;
        ctx.stroke();
        
        // Písmeno "C" uprostřed
        ctx.fillStyle = '#D4AF37';
        ctx.font = `${this.radius * 1.2}px Arial`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('C', 0, 0);
        
        ctx.restore();
        
        // Efekt při sbírání
        if (this.collected) {
            const progress = this.collectionTimer / this.collectionDuration;
            const alpha = 1 - progress;
            
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius * 3, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255, 215, 0, ${alpha * 0.3})`;
            ctx.fill();
        }
    }
}