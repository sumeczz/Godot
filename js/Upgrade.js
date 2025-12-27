class Upgrade {
    static upgrades = [
        {
            id: 'damage',
            name: 'POŠKOZENÍ',
            description: 'Zvyš poškození o 25%',
            value: 1.25,
            type: 'damage'
        },
        {
            id: 'fireRate',
            name: 'RYCHLOST PALBY',
            description: 'Zrychli útoky o 20%',
            value: 1.2,
            type: 'fireRate'
        },
        {
            id: 'bulletCount',
            name: 'VÍCE STŘEL',
            description: 'Přidej +1 střelu na útok',
            value: 1,
            type: 'bulletCount'
        },
        {
            id: 'speed',
            name: 'RYCHLOST',
            description: 'Zvyš rychlost pohybu o 15%',
            value: 1.15,
            type: 'speed'
        },
        {
            id: 'maxHealth',
            name: 'MAXIMÁLNÍ ŽIVOTY',
            description: 'Přidej +20 maximálních životů',
            value: 20,
            type: 'maxHealth'
        },
        {
            id: 'coinDropChance',
            name: 'MINCE',
            description: 'Zvyš šanci na drop mincí o 10%',
            value: 0.1,
            type: 'coinDropChance'
        },
        {
            id: 'lifeSteal',
            name: 'LIFESTEAL',
            description: 'Získej 5% poškození zpět jako životy',
            value: 0.05,
            type: 'lifeSteal'
        },
        {
            id: 'area',
            name: 'DOSAH ÚTOKU',
            description: 'Zvyš dosah útoků o 20%',
            value: 1.2,
            type: 'fireRate' // Použijeme fireRate pro jednoduchost
        }
    ];
    
    static getRandomUpgrades(count = 3) {
        const shuffled = [...this.upgrades].sort(() => Math.random() - 0.5);
        return shuffled.slice(0, count);
    }
    
    static createUpgradeElement(upgrade, index) {
        const div = document.createElement('div');
        div.className = 'upgrade-card';
        div.dataset.index = index;
        
        div.innerHTML = `
            <h3>${upgrade.name}</h3>
            <p>${upgrade.description}</p>
            <div class="upgrade-value">+${upgrade.value * 100}%</div>
        `;
        
        return div;
    }
}