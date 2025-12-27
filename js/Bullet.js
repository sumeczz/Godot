class Bullet {
    constructor(x, y, dirX, dirY, damage, player) {
        this.x = x;
        this.y = y;
        this.dirX = dirX;
        this.dirY = dirY;
        this.speed = 500;
        this.damage = damage;
        this.radius = 4;
        this.player = player;
        this.lifeTime = 2000; // ms
        this.age = 0;
        this.color = '#FFFF00';
        this.trail = [];
        this.maxTrailLength = 5;
    }
    
    update(deltaTime) {
        // Pohyb
        this.x += this.dirX * this.speed * deltaTime;
        this.y += this.dirY * this.speed * deltaTime;
        
        // Přidá pozici do stopy
        this.trail.push({ x: this.x, y: this.y });
        if (this.trail.length > this.maxTrailLength) {
            this.trail.shift();
        }
        
        // Stárnutí
        this.age += deltaTime;
        
        // Ošetření mimo canvas
        return this.age >= this.lifeTime || 
               this.x < -100 || this.x > 900 || 
               this.y < -100 || this.y > 700;
    }
    
    draw(ctx) {
        // Nakresli stopu
        for (let i = 0; i < this.trail.length; i++) {
            const point = this.trail[i];
            const alpha = i / this.trail.length;
            
            ctx.beginPath();
            ctx.arc(point.x, point.y, this.radius * alpha, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255, 255, 0, ${alpha * 0.5})`;
            ctx.fill();
        }
        
        // Hlavní část střely
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = this.color;
        ctx.fill();
        
        // Zářící efekt
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius * 2, 0, Math.PI * 2);
        const gradient = ctx.createRadialGradient(
            this.x, this.y, 0,
            this.x, this.y, this.radius * 2
        );
        gradient.addColorStop(0, 'rgba(255, 255, 0, 0.3)');
        gradient.addColorStop(1, 'rgba(255, 255, 0, 0)');
        ctx.fillStyle = gradient;
        ctx.fill();
    }
}