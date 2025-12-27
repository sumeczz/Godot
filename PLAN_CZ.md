# Plán: Roguelike upgrade s Wave System a XP Levelingem

## Přehled transformace

Transformace z jednoduchého VS-klonu do Roguelike hry přidáním:
1. **XP/Level systém** - Hráč sbírá XP, leveluje se, ziskává Body Schopností (Ability Points)
2. **Pokročilý Wave systém** - Dynamické generování vln s typu nepřátel, vzory spawnu, time-based escalation
3. **Roguelike mechaniky** - Run-based gameplay, procedurální mapy, permadeath, meta-progression
4. **Skill tree** - Hráč si vybírá upgrades z kategorizovaného stromu (Damage, Defense, Utility)

---

## 1. XP a Level System

### 1.1 Systém získávání XP
```
Zdroje XP:
- Zabití nepřítele: BASE_ENEMY_XP (škáluje se vlnou)
- Sbírání coinDropů: COIN_XP_VALUE
- Bonus: Streak kill (zabití N nepřátel bez zásahu) = +20% XP
```

### 1.2 Level curva
```
Úroveň 1: 0 XP (start)
Úroveň 2: 100 XP
Úroveň 3: 250 XP (cumulative)
Úroveň N: XP_THRESHOLD * (N ^ GROWTH_FACTOR)
  - GROWTH_FACTOR = 1.15 → mírně exponenciální

Max úroveň: 30 (soft cap, ale hráč může pokračovat)
```

### 1.3 Implementace v kódu
Nový soubor: **Player.js** rozšírení
```javascript
class Player {
  constructor() {
    this.level = 1;
    this.currentXP = 0;
    this.nextLevelXP = 100;
    this.abilityPoints = 0; // Body schopností
    this.xpMultiplier = 1.0; // Za upgrady/passive skills
  }
  
  addXP(amount) {
    this.currentXP += amount * this.xpMultiplier;
    while (this.currentXP >= this.nextLevelXP) {
      this.levelUp();
    }
  }
  
  levelUp() {
    this.currentXP -= this.nextLevelXP;
    this.level++;
    this.abilityPoints++; // Hráč dostane 1 bod na poziun
    this.nextLevelXP = Math.ceil(100 * Math.pow(this.level, 1.15));
    
    // Trigger upgrade menu - viz sekce 3
    Game.showLevelUpMenu();
  }
}
```

### 1.4 UI pro XP
- **Level display**: "Lvl 5"
- **XP bar**: currentXP / nextLevelXP progress bar
- **Level-up notifikace**: "LEVEL UP! +1 Ability Point"

---

## 2. Pokročilý Wave System

### 2.1 Wave Struktura
Každá vlna má:
```
wave = {
  waveNumber: 5,
  durationSeconds: 45,
  enemyTypes: [
    { type: 'weak', count: 8, spawnRate: 0.5 },
    { type: 'normal', count: 5, spawnRate: 0.3 },
    { type: 'elite', count: 2, spawnRate: 0.1 }
  ],
  baseEnemiesToSpawn: 15,
  difficultyMultiplier: 1 + (wave - 1) * 0.25,
  bossProbability: wave >= 5 ? 0.1 : 0
}
```

### 2.2 Enemy Type Definice
```javascript
ENEMY_TYPES = {
  weak: {
    hp: 1,
    speed: 60,
    damage: 5,
    size: 8,
    xpReward: 10,
    coinDropChance: 0.3,
    color: '#ff6b6b'
  },
  normal: {
    hp: 3,
    speed: 80,
    damage: 10,
    size: 12,
    xpReward: 25,
    coinDropChance: 0.5,
    color: '#ff3333'
  },
  elite: {
    hp: 8,
    speed: 100,
    damage: 20,
    size: 16,
    xpReward: 60,
    coinDropChance: 0.8,
    color: '#cc0000'
  },
  boss: {
    hp: 50,
    speed: 70,
    damage: 40,
    size: 24,
    xpReward: 500,
    coinDropChance: 1.0,
    color: '#000000'
  }
}
```

### 2.3 Wave Progression
```
Vlna 1-2: Pouze weak nepřátelé (tutoriál)
Vlna 3-5: Mix weak + normal
Vlna 6-10: Normal + elite mix
Vlna 11+: Všichni + občasní bosové

Dynamická obtížnost:
- Každá vlna +1 zusádi nepřátel
- Každá 3. vlna -20% spawn delay (zrychlení)
- Každá 5. vlna +1 elitní nepřítel
- Každá 10. vlna BOSS WAVE (všichni jsou elite+)
```

### 2.4 Wave State Management
```javascript
class WaveManager {
  constructor() {
    this.currentWave = 1;
    this.waveStartTime = Date.now();
    this.waveActive = true;
    this.enemiesToSpawn = [];
    this.spawnQueue = [];
  }
  
  startWave(waveNum) {
    this.currentWave = waveNum;
    this.waveActive = true;
    this.enemiesToSpawn = this._generateWaveEnemies(waveNum);
    this.spawnQueue = this._createSpawnSchedule();
  }
  
  _generateWaveEnemies(waveNum) {
    // Procedurální generování na základě wave čísla
    let enemies = [];
    const difficulty = 1 + (waveNum - 1) * 0.2;
    
    if (waveNum <= 2) {
      enemies = Array(8).fill('weak');
    } else if (waveNum <= 5) {
      enemies = Array(5).fill('normal').concat(Array(5).fill('weak'));
    } else if (waveNum <= 10) {
      enemies = Array(8).fill('normal').concat(Array(3).fill('elite'));
    } else {
      enemies = Array(10).fill('normal').concat(Array(5).fill('elite'));
      if (waveNum % 10 === 0) enemies.push('boss');
    }
    
    return enemies;
  }
}
```

---

## 3. Skill Tree / Upgrade System 2.0

### 3.1 Skill Tree Struktura
Místo random upgradů → Skill Tree s 3 hlavními větvemi:

```
SKILL_TREE = {
  offense: [
    { id: 'damage_1', name: 'Increased Damage', effect: '+15% damage', cost: 1, prereq: null },
    { id: 'damage_2', name: 'Critical Strike', effect: '+20% crit chance', cost: 1, prereq: 'damage_1' },
    { id: 'firerate_1', name: 'Faster Shooting', effect: '+20% fire rate', cost: 1, prereq: null },
    { id: 'multishot', name: 'Multishot', effect: '+2 bullets', cost: 2, prereq: 'firerate_1' },
    { id: 'piercing', name: 'Piercing Shots', effect: 'Bullets go through enemies', cost: 2, prereq: null }
  ],
  defense: [
    { id: 'hp_1', name: 'Extra Health', effect: '+20 max HP', cost: 1, prereq: null },
    { id: 'armor_1', name: 'Armor', effect: '-20% damage taken', cost: 1, prereq: 'hp_1' },
    { id: 'healing', name: 'Vampirism', effect: '+10% heal on kill', cost: 2, prereq: 'hp_1' },
    { id: 'dodge', name: 'Evasion', effect: '+15% dodge chance', cost: 2, prereq: null }
  ],
  utility: [
    { id: 'speed_1', name: 'Faster Movement', effect: '+25% move speed', cost: 1, prereq: null },
    { id: 'xp_gain', name: 'XP Boost', effect: '+20% XP gain', cost: 1, prereq: null },
    { id: 'coin_magnet', name: 'Coin Magnet', effect: 'Coins auto-collect', cost: 2, prereq: null },
    { id: 'lucky', name: 'Lucky', effect: '+25% coin drop chance', cost: 1, prereq: 'coin_magnet' }
  ]
}
```

### 3.2 Level-up Menu
Když hráč levelu-up:
```
┌─────────────────────────┐
│ LEVEL UP! +1 Skill Point│
│                         │
│ Offense    Defense Util │
│ ├─ Damage  ├─ Health    │
│ ├─ Firerate├─ Armor    │
│ └─ Piercing└─ Dodge    │
│                         │
│ [Nahle náhodně 3 z 15] │
│ 1. +15% Damage [?]      │
│ 2. +20% Fire Rate [✓]   │
│ 3. +25% Move Speed      │
│                         │
│ [Klikni pro výběr]      │
└─────────────────────────┘
```

### 3.3 Implementace
```javascript
class SkillTree {
  constructor() {
    this.unlockedSkills = new Set();
    this.skillPoints = 0;
  }
  
  unlockSkill(skillId) {
    const skill = this.findSkill(skillId);
    if (!skill) return false;
    
    // Check prerequisites
    if (skill.prereq && !this.unlockedSkills.has(skill.prereq)) {
      return false;
    }
    
    this.unlockedSkills.add(skillId);
    this.applySkillEffect(skill);
    return true;
  }
  
  applySkillEffect(skill) {
    // Dynamicky aplikovat efekt na Player
    switch(skill.id) {
      case 'damage_1':
        Player.damageMultiplier *= 1.15;
        break;
      case 'armor_1':
        Player.damageReduction = 0.2;
        break;
      // ... atd
    }
  }
  
  getAvailableSkills() {
    // Vrací 3 random vybrané skiely k upgradu
    const available = SKILL_TREE.all.filter(s => 
      !this.unlockedSkills.has(s.id) &&
      (!s.prereq || this.unlockedSkills.has(s.prereq))
    );
    return this._randomSample(available, 3);
  }
}
```

---

## 4. Roguelike Mechaniky

### 4.1 Run Structure
```
Začátek Run:
├─ Hráč start na lvl 1, 100 HP
├─ 0 upgrades
└─ Cíl: Přežít co nejdéle

Během Run:
├─ Vlny se generují dynamicky
├─ Hráč získává XP a leveluje
├─ Vybírá si upgrady z Skill Tree
└─ Sbírá mince (currency pro meta-progression)

Konec Run:
├─ Hráč zemře (permadeath)
├─ Score = (wave * 100) + (level * 50) + survived_time
├─ Mince se převádějí na meta-currency (Meta Coins)
└─ Vrácení na home screen
```

### 4.2 Meta-progression (Mezi Runy)
Nový soubor: **MetaProgression.js**
```javascript
class MetaProgression {
  constructor() {
    this.totalMetaCoins = 0;
    this.unlockedUpgrades = new Set(); // Permanentní bonusy
    this.statistics = {
      totalRunsCompleted: 0,
      personalBest: 0,
      totalTimePlayedSeconds: 0,
      enemiesKilled: 0
    }
  }
  
  addMetaCoins(amount) {
    this.totalMetaCoins += amount;
    this.saveToLocalStorage();
  }
  
  purchasePermanentUpgrade(upgradeId, cost) {
    if (this.totalMetaCoins >= cost) {
      this.totalMetaCoins -= cost;
      this.unlockedUpgrades.add(upgradeId);
      this.saveToLocalStorage();
      return true;
    }
    return false;
  }
}
```

**Permanentní upgrades (obchod):**
- Meta Coins Cost | Efekt
- 50 | +10% XP gain (permanent)
- 75 | +1 starting HP per run
- 100 | Unlock new skill in tree
- 150 | Reduce wave 1 difficulty by 20%
- 200 | Add new enemy type (challenge)

### 4.3 Home Screen / Main Menu
```
┌──────────────────────────────┐
│  VAMPIRE SURVIVORS ROGUELIKE  │
│                              │
│  [NEW RUN]  [STATS]  [SHOP]  │
│                              │
│  Personal Best: Wave 15      │
│  Meta Coins: 325             │
│  Runs Completed: 7           │
│  Total Play Time: 2h 15m     │
└──────────────────────────────┘
```

---

## 5. Další Roguelike Úpravy

### 5.1 Mapa / Spawn Zóny
```javascript
class Arena {
  constructor(width = 1200, height = 800) {
    this.width = width;
    this.height = height;
    this.spawnZones = [
      { x: 0, y: 0, w: 100, h: 100 },      // Top-left
      { x: width - 100, y: 0, w: 100, h: 100 }, // Top-right
      // ... všechny 4 rohy + 4 strany
    ];
    
    // Procedurální umístění překážek (optional)
    this.obstacles = this._generateObstacles();
  }
  
  getRandomSpawnZone() {
    return this.spawnZones[Math.floor(Math.random() * this.spawnZones.length)];
  }
}
```

### 5.2 Proceduální Generování Vln
Wave algoritmus by měl být deterministický (aby se vlny lišily, ale byly reproducible):
```javascript
function generateWave(waveNum, seed = null) {
  const rng = new SeededRandom(seed || waveNum);
  
  const baseCount = 5 + Math.floor(waveNum / 2);
  const eliteCount = Math.floor(waveNum / 3);
  const duration = 30 + Math.min(waveNum * 2, 60);
  
  return {
    number: waveNum,
    duration,
    enemies: [
      ...Array(baseCount).fill('normal'),
      ...Array(eliteCount).fill('elite'),
      ...(waveNum % 5 === 0 ? ['boss'] : [])
    ]
  };
}
```

### 5.3 Permadeath Mekanika
Hráč zemře → Run skončí, vrací se na home screen:
```javascript
class Game {
  playerDied() {
    const runDuration = Date.now() - this.runStartTime;
    const score = this._calculateScore();
    const metaCoinReward = Math.floor(score / 100);
    
    MetaProgression.addMetaCoins(metaCoinReward);
    MetaProgression.recordRun({
      waveReached: this.currentWave,
      levelReached: Player.level,
      score,
      duration: runDuration,
      timestamp: Date.now()
    });
    
    this.showGameOverScreen(score, metaCoinReward);
  }
}
```

### 5.4 Balancing pro XP
S XP systemem musíme hlídat exponenciální růst:
```
Vlna 1-3: 1 enemy = ~10 XP → +level ~every 2 waves
Vlna 5-10: 1 enemy = ~30 XP → +level every 1-2 waves
Vlna 15+: 1 enemy = ~100 XP → +level ~every wave

XP požadavky také rostou exponenciálně, aby se vyvažilo
```

---

## 6. Nové Soubory k Vytvoření

| Soubor | Role | Priorita |
|--------|------|----------|
| **WaveManager.js** | Generování a správa vln | P0 |
| **SkillTree.js** | Skill tree a upgrade menu | P0 |
| **MetaProgression.js** | Meta coins, stats, obchod | P1 |
| **Arena.js** | Mapa a spawn zóny | P1 |
| **LevelUpScreen.js** | UI pro výběr upgradů | P0 |
| **GameOverScreen.js** | Zobrazení skóre, meta coins | P1 |
| **SeededRandom.js** | Deterministické generování | P2 |

---

## 7. Upravit Existující Soubory

### Player.js
- Přidat `level`, `currentXP`, `nextLevelXP`, `abilityPoints`
- Přidat `addXP()`, `levelUp()` metody
- Přidat `damageMultiplier`, `healthMultiplier`, `speedMultiplier` fields

### Game.js
- Integrace WaveManager
- Přidat XP reward na kill
- Volat `Player.addXP()` při death nepřítele
- Detekce level-up → show upgrade menu
- Integrace permadeath → show game over → meta progression

### Enemy.js
- Enemy typ (weak, normal, elite, boss) → XP a damage škálování
- Visual feedback (barva, velikost) na základě typu

### UI.js
- Přidat level display s XP bar
- Přidat skill tree visualization
- Přidat meta coins display
- Home screen s NEW RUN / STATS / SHOP tlačítky

---

## 8. Implementační Plán (Pořadí)

### Sprint 1: Základní XP (1 den)
1. Rozšířit Player.js o XP
2. Enemy death → addXP call
3. Zobrazit Level + XP bar

### Sprint 2: Skill Tree (2 dny)
1. Vytvořit SkillTree.js
2. Level-up menu UI
3. Skill effects aplikace

### Sprint 3: Wave Manager (2 dny)
1. WaveManager.js s procedurálním generováním
2. Enemy types (weak, normal, elite, boss)
3. Dynamic scaling

### Sprint 4: Meta Progression (1-2 dny)
1. MetaProgression.js
2. Meta coins za run
3. Shop UI

### Sprint 5: Polish (1 den)
1. Game over screen
2. Stats tracking
3. Home screen UI

**Celkem: 7-8 dní na full Roguelike upgrade**

---

## 9. Klíčové Design Rozhodnutí

| Aspekt | Volba | Důvod |
|--------|-------|-------|
| Max Level | 30 | Soft cap - hráč může pokračovat dál |
| XP Growth | 1.15x exponential | Zajišťuje steady progression bez softlock |
| Skill Points | 1 per level | Umožňuje stabilní path bez RNG |
| Meta Currency | Za vyhrané body, ne jen mince | Rewards výkonu, ne grindingu |
| Permadeath | Ano | Roguelike core mechanic |
| Save System | Meta progression + stats, ne run state | Klasický roguelike přístup |

---

## 10. Možná Rozšíření (Post-MVP)

- Achievements & Unlockables (nové skill tree nodes za milníky)
- Daily Challenges (speciální run podmínky)
- Leaderboard (cloud sync)
- Procedurální map obstacles
- Special enemy behaviors (swarmers, tanks, casters)
- Passive effects od skill tree (aura effects)
