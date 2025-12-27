// Utility funkce pro hru
class Utils {
    // Zkontroluje kolizi mezi dvěma kruhovými entitami
    static checkCollision(entity1, entity2) {
        const dx = entity1.x - entity2.x;
        const dy = entity1.y - entity2.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        const minDistance = entity1.radius + entity2.radius;
        
        return distance < minDistance;
    }
    
    // Vypočítá vzdálenost mezi dvěma body
    static distance(x1, y1, x2, y2) {
        const dx = x2 - x1;
        const dy = y2 - y1;
        return Math.sqrt(dx * dx + dy * dy);
    }
    
    // Generuje náhodné číslo v rozsahu
    static random(min, max) {
        return Math.random() * (max - min) + min;
    }
    
    // Generuje náhodné celé číslo v rozsahu
    static randomInt(min, max) {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    }
    
    // Lineární interpolace
    static lerp(start, end, t) {
        return start * (1 - t) + end * t;
    }
    
    // Normalizuje úhel na rozsah 0-2π
    static normalizeAngle(angle) {
        while (angle < 0) angle += Math.PI * 2;
        while (angle >= Math.PI * 2) angle -= Math.PI * 2;
        return angle;
    }
    
    // Vypočítá úhel mezi dvěma body
    static angleBetween(x1, y1, x2, y2) {
        return Math.atan2(y2 - y1, x2 - x1);
    }
    
    // Získá náhodný prvek z pole
    static randomFromArray(array) {
        return array[Math.floor(Math.random() * array.length)];
    }
    
    // Omezí číslo na rozsah
    static clamp(value, min, max) {
        return Math.min(Math.max(value, min), max);
    }
    
    // Formátuje číslo s čárkami
    static formatNumber(num) {
        return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    }
}