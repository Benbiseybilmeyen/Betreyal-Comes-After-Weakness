export class GameRoom {
  constructor() {
    this.players = {};
    this.structures = [];
    this.enemies = [];
    this.units = [];
    this.resources = [];
    this.mapSize = { width: 64, height: 64 }; // 64x64 grid
    
    this.time = 0;
    this.dayDuration = 1200; // ticks
    this.isNight = false;
    this.wave = 0;
    
    this.generateMap();
  }

  generateMap() {
    // Generate some basic resource nodes
    for (let i = 0; i < 30; i++) {
      this.resources.push({
        id: `res_${i}`,
        type: Math.random() > 0.7 ? 'iron' : Math.random() > 0.5 ? 'wood' : 'stone',
        x: Math.floor(Math.random() * (this.mapSize.width - 4)) + 2,
        y: Math.floor(Math.random() * (this.mapSize.height - 4)) + 2,
        amount: 500
      });
    }
  }

  addPlayer(config) {
    this.players[config.id] = {
      id: config.id,
      color: config.color,
      baseSpawned: false,
      base: null,
      resources: { wood: 100, stone: 100, iron: 0 }
    };
    return this.getState();
  }

  removePlayer(id) {
    delete this.players[id];
    // Remove their units
    this.units = this.units.filter(u => u.owner !== id);
    // Remove their structures
    this.structures = this.structures.filter(s => s.owner !== id);
  }

  getPlayer(id) {
    return this.players[id];
  }

  spawnBase(playerId, x, y) {
    const player = this.players[playerId];
    if (!player || player.baseSpawned) return false;

    // Check bounds
    if (x < 2 || y < 2 || x >= this.mapSize.width - 2 || y >= this.mapSize.height - 2) return false;

    player.baseSpawned = true;
    player.base = { x, y, hp: 1000, maxHp: 1000 };
    
    // Add base structure
    this.structures.push({
      id: `base_${playerId}`,
      owner: playerId,
      type: 'base',
      x, y,
      hp: 1000
    });

    // Spawn hero unit at base location
    this.units.push({
      id: `hero_${playerId}`,
      owner: playerId,
      type: 'hero',
      x: x,
      y: y,
      targetX: x,
      targetY: y,
      hp: 200,
      maxHp: 200,
      damage: 25,
      attackRange: 1.5,
      attackCooldown: 0,
      attackSpeed: 5, // ticks between attacks
      moveSpeed: 0.15,
      dead: false,
      respawnTimer: 0,
      respawnDuration: 100 // 10 seconds at 10 tps
    });

    return true;
  }

  moveHero(playerId, tx, ty) {
    const hero = this.units.find(u => u.owner === playerId && u.type === 'hero');
    if (!hero || hero.dead) return false;

    // Clamp target to map
    hero.targetX = Math.max(0, Math.min(this.mapSize.width - 1, tx));
    hero.targetY = Math.max(0, Math.min(this.mapSize.height - 1, ty));
    return true;
  }

  buildStructure(playerId, data) {
    const player = this.players[playerId];
    if (!player) return false;
    
    const costs = {
      wall: { wood: 10, stone: 10 },
      tower: { wood: 50, stone: 50 }
    };

    const cost = costs[data.type];
    if (!cost) return false;

    if (player.resources.wood >= cost.wood && player.resources.stone >= cost.stone) {
      player.resources.wood -= cost.wood;
      player.resources.stone -= cost.stone;
      
      this.structures.push({
        id: `struct_${Date.now()}_${Math.random()}`,
        owner: playerId,
        type: data.type,
        x: data.x,
        y: data.y,
        hp: data.type === 'wall' ? 500 : 300,
        maxHp: data.type === 'wall' ? 500 : 300
      });
      return true;
    }
    return false;
  }

  getStructures() {
    return this.structures;
  }

  getState() {
    return {
      players: this.players,
      structures: this.structures,
      enemies: this.enemies,
      units: this.units,
      resources: this.resources,
      time: this.time,
      isNight: this.isNight,
      wave: this.wave
    };
  }

  dist(ax, ay, bx, by) {
    return Math.sqrt((ax - bx) ** 2 + (ay - by) ** 2);
  }

  tick() {
    this.time++;
    let stateChanged = false;
    
    // Time cycle logic
    if (this.time >= this.dayDuration) {
      this.time = 0;
      this.isNight = !this.isNight;
      stateChanged = true;
      if (this.isNight) {
        this.wave++;
        this.spawnEnemies();
      }
    }

    // ---- Hero Unit Logic ----
    this.units.forEach(unit => {
      if (unit.type !== 'hero') return;

      // Handle respawn
      if (unit.dead) {
        unit.respawnTimer--;
        if (unit.respawnTimer <= 0) {
          // Revive at base
          const player = this.players[unit.owner];
          if (player && player.base) {
            unit.dead = false;
            unit.hp = unit.maxHp;
            unit.x = player.base.x;
            unit.y = player.base.y;
            unit.targetX = player.base.x;
            unit.targetY = player.base.y;
          }
        }
        stateChanged = true;
        return;
      }

      // Cooldown
      if (unit.attackCooldown > 0) unit.attackCooldown--;

      // Check for nearby enemies to auto-attack
      let attacked = false;
      for (const enemy of this.enemies) {
        const d = this.dist(unit.x, unit.y, enemy.x, enemy.y);
        if (d <= unit.attackRange && unit.attackCooldown <= 0) {
          enemy.hp -= unit.damage;
          unit.attackCooldown = unit.attackSpeed;
          attacked = true;
          stateChanged = true;
          break;
        }
      }

      // Move toward target if not in combat range of any enemy
      if (!attacked) {
        const dx = unit.targetX - unit.x;
        const dy = unit.targetY - unit.y;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d > 0.2) {
          unit.x += (dx / d) * unit.moveSpeed;
          unit.y += (dy / d) * unit.moveSpeed;
          stateChanged = true;
        }
      }

      // Check hero death
      if (unit.hp <= 0) {
        unit.dead = true;
        unit.respawnTimer = unit.respawnDuration;
        stateChanged = true;
      }
    });

    // ---- Tower Attack Logic ----
    this.structures.forEach(struct => {
      if (struct.type !== 'tower') return;
      const towerRange = 5;
      
      for (const enemy of this.enemies) {
        const d = this.dist(struct.x, struct.y, enemy.x, enemy.y);
        if (d <= towerRange) {
          enemy.hp -= 3; // Tower does 3 damage per tick
          stateChanged = true;
          break;
        }
      }
    });

    // ---- Enemy Logic ----
    if (this.enemies.length > 0) {
      this.enemies.forEach(enemy => {
        // Find nearest target (base, hero, or structure)
        let nearest = null;
        let nearestType = null;
        let minDist = Infinity;
        
        // Check bases
        Object.values(this.players).forEach(p => {
          if (p.baseSpawned && p.base) {
            const d = this.dist(p.base.x, p.base.y, enemy.x, enemy.y);
            if (d < minDist) {
              minDist = d;
              nearest = p.base;
              nearestType = 'base';
            }
          }
        });

        // Check heroes (enemies will aggro on nearby heroes)
        this.units.forEach(unit => {
          if (unit.dead) return;
          const d = this.dist(unit.x, unit.y, enemy.x, enemy.y);
          if (d < minDist && d < 8) { // Aggro range of 8 tiles
            minDist = d;
            nearest = unit;
            nearestType = 'hero';
          }
        });

        if (nearest && minDist > 1) {
          // Move towards target
          const dx = (nearestType === 'base' ? nearest.x : nearest.x) - enemy.x;
          const dy = (nearestType === 'base' ? nearest.y : nearest.y) - enemy.y;
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d > 0) {
            enemy.x += (dx / d) * 0.12;
            enemy.y += (dy / d) * 0.12;
          }
          stateChanged = true;
        } else if (nearest && minDist <= 1) {
          // Attack target
          if (nearestType === 'base') {
            nearest.hp -= enemy.damage;
          } else if (nearestType === 'hero') {
            nearest.hp -= enemy.damage;
          }
          stateChanged = true;
        }
      });

      // Remove dead enemies
      const before = this.enemies.length;
      this.enemies = this.enemies.filter(e => e.hp > 0);
      if (this.enemies.length !== before) stateChanged = true;
    }

    // ---- Resource Collection (passive, near base) ----
    Object.values(this.players).forEach(p => {
      if (!p.baseSpawned || !p.base) return;
      this.resources.forEach(res => {
        if (res.amount <= 0) return;
        const d = this.dist(p.base.x, p.base.y, res.x, res.y);
        if (d <= 5) { // Collection range
          const harvest = Math.min(1, res.amount);
          res.amount -= harvest;
          p.resources[res.type] = (p.resources[res.type] || 0) + harvest;
          stateChanged = true;
        }
      });
    });

    // Remove depleted resources
    this.resources = this.resources.filter(r => r.amount > 0);

    if (stateChanged || this.time % 10 === 0) {
       return this.getState();
    }
    return null;
  }

  spawnEnemies() {
    const numEnemies = this.wave * 5;
    for (let i = 0; i < numEnemies; i++) {
        // Spawn from edges
        const edge = Math.floor(Math.random() * 4);
        let x = 0;
        let y = 0;
        if (edge === 0) { x = Math.random() * this.mapSize.width; y = 0; }
        else if (edge === 1) { x = this.mapSize.width; y = Math.random() * this.mapSize.height; }
        else if (edge === 2) { x = Math.random() * this.mapSize.width; y = this.mapSize.height; }
        else { x = 0; y = Math.random() * this.mapSize.height; }
        
        this.enemies.push({
            id: `enemy_${this.wave}_${i}`,
            type: 'runner',
            x, y,
            hp: 50 + this.wave * 10,
            maxHp: 50 + this.wave * 10,
            damage: 5 + this.wave * 2
        });
    }
  }
}
