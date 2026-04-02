export class Renderer {
  constructor(canvas, tileSize = 32) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.tileSize = tileSize;
    this.camera = { x: 0, y: 0 };
    this.state = null;
    this.tick = 0;
    this.particles = [];
  }

  setState(state) {
    this.state = state;
  }

  setCamera(x, y) {
    this.camera.x = x;
    this.camera.y = y;
  }

  // Utility: world tile to screen pixel
  worldToScreen(tx, ty) {
    return {
      px: tx * this.tileSize - this.camera.x,
      py: ty * this.tileSize - this.camera.y,
    };
  }

  addParticle(x, y, color, life = 15) {
    this.particles.push({
      x: x * this.tileSize,
      y: y * this.tileSize,
      vx: (Math.random() - 0.5) * 3,
      vy: (Math.random() - 0.5) * 3 - 1,
      color,
      life,
      maxLife: life,
      size: Math.random() * 4 + 2,
    });
  }

  drawParticles() {
    this.particles = this.particles.filter(p => p.life > 0);
    this.particles.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.1;
      p.life--;
      const alpha = p.life / p.maxLife;
      this.ctx.globalAlpha = alpha;
      this.ctx.fillStyle = p.color;
      this.ctx.beginPath();
      this.ctx.arc(p.x - this.camera.x, p.y - this.camera.y, p.size * alpha, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.globalAlpha = 1;
    });
  }

  drawGround() {
    const { width, height } = this.canvas;
    const mapW = 64 * this.tileSize;
    const mapH = 64 * this.tileSize;

    // Base terrain color — subtle hex pattern
    this.ctx.fillStyle = this.state.isNight ? '#0d1b2a' : '#1a2a3a';
    this.ctx.fillRect(-this.camera.x, -this.camera.y, mapW, mapH);

    // Draw subtle noise-like terrain patches
    this.ctx.globalAlpha = 0.07;
    for (let x = 0; x < 64; x += 2) {
      for (let y = 0; y < 64; y += 2) {
        const hash = ((x * 31 + y * 7) % 13);
        if (hash < 4) {
          this.ctx.fillStyle = '#2ecc71';
          this.ctx.fillRect(
            x * this.tileSize - this.camera.x,
            y * this.tileSize - this.camera.y,
            this.tileSize * 2,
            this.tileSize * 2
          );
        }
      }
    }
    this.ctx.globalAlpha = 1;

    // Grid lines
    this.ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    this.ctx.lineWidth = 1;
    for (let x = 0; x <= 64; x++) {
      this.ctx.beginPath();
      this.ctx.moveTo(x * this.tileSize - this.camera.x, -this.camera.y);
      this.ctx.lineTo(x * this.tileSize - this.camera.x, mapH - this.camera.y);
      this.ctx.stroke();
    }
    for (let y = 0; y <= 64; y++) {
      this.ctx.beginPath();
      this.ctx.moveTo(-this.camera.x, y * this.tileSize - this.camera.y);
      this.ctx.lineTo(mapW - this.camera.x, y * this.tileSize - this.camera.y);
      this.ctx.stroke();
    }

    // Map border glow
    this.ctx.strokeStyle = 'rgba(100,180,255,0.3)';
    this.ctx.lineWidth = 3;
    this.ctx.strokeRect(-this.camera.x, -this.camera.y, mapW, mapH);
  }

  drawResources() {
    if (!this.state.resources) return;
    const t = this.tileSize;
    const pulse = Math.sin(this.tick * 0.1) * 0.15 + 0.85;

    this.state.resources.forEach(res => {
      const { px, py } = this.worldToScreen(res.x, res.y);

      if (res.type === 'wood') {
        // Tree trunk
        this.ctx.fillStyle = '#6d4c41';
        this.ctx.fillRect(px + t/2 - 3, py + t/2, 6, t/2 - 2);
        // Tree crown
        this.ctx.fillStyle = `rgba(46,125,50,${pulse})`;
        this.ctx.beginPath();
        this.ctx.arc(px + t/2, py + t/2 - 2, 11, 0, Math.PI * 2);
        this.ctx.fill();
        // Highlight
        this.ctx.fillStyle = 'rgba(102,187,106,0.5)';
        this.ctx.beginPath();
        this.ctx.arc(px + t/2 - 3, py + t/2 - 6, 5, 0, Math.PI * 2);
        this.ctx.fill();
      } else if (res.type === 'stone') {
        // Stone chunks
        this.ctx.fillStyle = `rgba(120,120,140,${pulse})`;
        this.ctx.beginPath();
        this.ctx.moveTo(px + 6, py + t - 6);
        this.ctx.lineTo(px + 14, py + 8);
        this.ctx.lineTo(px + 24, py + 10);
        this.ctx.lineTo(px + t - 4, py + t - 6);
        this.ctx.closePath();
        this.ctx.fill();
        this.ctx.fillStyle = 'rgba(180,180,200,0.5)';
        this.ctx.beginPath();
        this.ctx.moveTo(px + 10, py + 8);
        this.ctx.lineTo(px + 18, py + 4);
        this.ctx.lineTo(px + 22, py + 8);
        this.ctx.closePath();
        this.ctx.fill();
      } else if (res.type === 'iron') {
        // Iron ore crystal
        this.ctx.fillStyle = `rgba(150,120,200,${pulse})`;
        this.ctx.beginPath();
        this.ctx.moveTo(px + t/2, py + 4);
        this.ctx.lineTo(px + t - 6, py + t/2);
        this.ctx.lineTo(px + t/2, py + t - 4);
        this.ctx.lineTo(px + 6, py + t/2);
        this.ctx.closePath();
        this.ctx.fill();
        this.ctx.fillStyle = 'rgba(220,200,255,0.6)';
        this.ctx.beginPath();
        this.ctx.moveTo(px + t/2, py + 4);
        this.ctx.lineTo(px + t/2 + 6, py + t/2 - 4);
        this.ctx.lineTo(px + t/2, py + t/2);
        this.ctx.closePath();
        this.ctx.fill();
      }
    });
  }

  drawBases() {
    if (!this.state.players) return;
    const t = this.tileSize;

    Object.values(this.state.players).forEach(p => {
      if (!p.baseSpawned || !p.base) return;
      const { px, py } = this.worldToScreen(p.base.x, p.base.y);

      // Territory glow
      const tcols = 5;
      const trows = 5;
      const territoryX = px - 2 * t;
      const territoryY = py - 2 * t;
      const territoryW = tcols * t;
      const territoryH = trows * t;

      this.ctx.globalAlpha = 0.12;
      this.ctx.fillStyle = p.color;
      this.ctx.fillRect(territoryX, territoryY, territoryW, territoryH);
      this.ctx.globalAlpha = 1;

      // Territory border (animated dash)
      this.ctx.save();
      this.ctx.strokeStyle = p.color;
      this.ctx.lineWidth = 2;
      this.ctx.setLineDash([8, 5]);
      this.ctx.lineDashOffset = -(this.tick % 26);
      this.ctx.strokeRect(territoryX, territoryY, territoryW, territoryH);
      this.ctx.setLineDash([]);
      this.ctx.restore();

      // Castle body
      this.ctx.fillStyle = '#546e7a';
      this.ctx.fillRect(px + 4, py + 8, t - 8, t - 8);
      // Battlements
      const merlons = 3;
      const merW = (t - 8) / (merlons * 2 - 1);
      for (let i = 0; i < merlons; i++) {
        this.ctx.fillRect(px + 4 + i * merW * 2, py + 2, merW, 8);
      }
      // Castle color stripe
      this.ctx.fillStyle = p.color;
      this.ctx.fillRect(px + 4, py + 8, t - 8, 4);
      // Gate
      this.ctx.fillStyle = '#37474f';
      this.ctx.fillRect(px + t/2 - 4, py + t/2 + 2, 8, t/2 - 2);
      // Flag pole
      this.ctx.fillStyle = '#ecf0f1';
      this.ctx.fillRect(px + t/2 - 1, py - 16, 2, 18);
      // Flag
      this.ctx.fillStyle = p.color;
      this.ctx.beginPath();
      this.ctx.moveTo(px + t/2 + 1, py - 16);
      this.ctx.lineTo(px + t/2 + 13, py - 10);
      this.ctx.lineTo(px + t/2 + 1, py - 4);
      this.ctx.fill();

      // HP Bar
      const barW = t + 8;
      const barX = px - 4;
      const barY = py - 26;
      this.ctx.fillStyle = '#1a1a2e';
      this.ctx.fillRect(barX, barY, barW, 6);
      this.ctx.fillStyle = p.base.hp / p.base.maxHp > 0.5 ? '#2ecc71' : p.base.hp / p.base.maxHp > 0.25 ? '#f39c12' : '#e74c3c';
      this.ctx.fillRect(barX, barY, barW * (p.base.hp / p.base.maxHp), 6);
      this.ctx.strokeStyle = 'rgba(255,255,255,0.3)';
      this.ctx.lineWidth = 1;
      this.ctx.strokeRect(barX, barY, barW, 6);

      // Player name overlay
      this.ctx.fillStyle = p.color;
      this.ctx.font = 'bold 10px Inter, sans-serif';
      this.ctx.textAlign = 'center';
      this.ctx.fillText('BASE', px + t / 2, py - 30);
      this.ctx.textAlign = 'left';

      // Hero respawn timer overlay near base
      const hero = this.state.units?.find(u => u.owner === p.id && u.type === 'hero');
      if (hero && hero.dead) {
        const secs = Math.ceil(hero.respawnTimer / 10);
        this.ctx.fillStyle = 'rgba(0,0,0,0.6)';
        this.ctx.fillRect(px - 20, py + t, t + 40, 22);
        this.ctx.fillStyle = '#e74c3c';
        this.ctx.font = 'bold 11px Inter, sans-serif';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(`⟳ Hero revives in ${secs}s`, px + t / 2, py + t + 15);
        this.ctx.textAlign = 'left';
      }
    });
  }

  drawStructures() {
    if (!this.state.structures) return;
    const t = this.tileSize;

    this.state.structures.forEach(struct => {
      if (struct.type === 'base') return;
      const { px, py } = this.worldToScreen(struct.x, struct.y);
      const owner = this.state.players?.[struct.owner];
      const ownerColor = owner?.color || '#aaa';

      if (struct.type === 'wall') {
        // Stone wall block
        this.ctx.fillStyle = '#78909c';
        this.ctx.fillRect(px + 2, py + 2, t - 4, t - 4);
        // Brick pattern
        this.ctx.fillStyle = 'rgba(0,0,0,0.2)';
        this.ctx.fillRect(px + 2, py + t/2, t - 4, 2);
        this.ctx.fillRect(px + t/2, py + 2, 2, t/2 - 2);
        this.ctx.fillRect(px + 4, py + t/2 + 2, t/2 - 2, 2);
        // Color accent
        this.ctx.fillStyle = ownerColor;
        this.ctx.globalAlpha = 0.3;
        this.ctx.fillRect(px + 2, py + 2, t - 4, 3);
        this.ctx.globalAlpha = 1;
        // HP bar
        this._drawHpBar(px, py - 8, t, struct.hp, struct.maxHp);
      } else if (struct.type === 'tower') {
        // Tower base
        this.ctx.fillStyle = '#546e7a';
        this.ctx.fillRect(px + 5, py + 8, t - 10, t - 8);
        // Tower top octagon
        this.ctx.fillStyle = '#78909c';
        this.ctx.beginPath();
        this.ctx.moveTo(px + 8, py + 8);
        this.ctx.lineTo(px + t - 8, py + 8);
        this.ctx.lineTo(px + t - 3, py + 2);
        this.ctx.lineTo(px + t - 3, py - 4);
        this.ctx.lineTo(px + t - 8, py - 8);
        this.ctx.lineTo(px + 8, py - 8);
        this.ctx.lineTo(px + 3, py - 4);
        this.ctx.lineTo(px + 3, py + 2);
        this.ctx.closePath();
        this.ctx.fill();
        // Tower color accent
        this.ctx.fillStyle = ownerColor;
        this.ctx.globalAlpha = 0.4;
        this.ctx.fillRect(px + 5, py + 8, t - 10, 3);
        this.ctx.globalAlpha = 1;
        // Arrow slit
        this.ctx.fillStyle = '#263238';
        this.ctx.fillRect(px + t/2 - 2, py - 6, 4, 10);
        // HP bar
        this._drawHpBar(px, py - 18, t, struct.hp, struct.maxHp);
      } else if (struct.type === 'barracks') {
        // Barracks building
        this.ctx.fillStyle = '#4a4a6a';
        this.ctx.fillRect(px + 2, py + 6, t - 4, t - 6);
        // Roof
        this.ctx.fillStyle = ownerColor;
        this.ctx.globalAlpha = 0.6;
        this.ctx.beginPath();
        this.ctx.moveTo(px, py + 6);
        this.ctx.lineTo(px + t/2, py - 4);
        this.ctx.lineTo(px + t, py + 6);
        this.ctx.closePath();
        this.ctx.fill();
        this.ctx.globalAlpha = 1;
        // Door
        this.ctx.fillStyle = '#37474f';
        this.ctx.fillRect(px + t/2 - 5, py + t - 8, 10, 8);
        // Windows
        this.ctx.fillStyle = 'rgba(255,230,100,0.5)';
        this.ctx.fillRect(px + 6, py + 12, 7, 7);
        this.ctx.fillRect(px + t - 13, py + 12, 7, 7);
        // HP bar
        this._drawHpBar(px, py - 14, t, struct.hp, struct.maxHp);
        // Production timer
        if (struct.trainTimer > 0) {
          const progress = 1 - struct.trainTimer / struct.trainDuration;
          this.ctx.fillStyle = 'rgba(0,0,0,0.6)';
          this.ctx.fillRect(px, py + t - 4, t, 6);
          this.ctx.fillStyle = '#f39c12';
          this.ctx.fillRect(px, py + t - 4, t * progress, 6);
          this.ctx.font = '9px Inter, sans-serif';
          this.ctx.fillStyle = '#fff';
          this.ctx.textAlign = 'center';
          this.ctx.fillText('⚔ Training...', px + t/2, py + t + 8);
          this.ctx.textAlign = 'left';
        }
      }
    });
  }

  _drawHpBar(px, py, w, hp, maxHp) {
    if (!maxHp || hp >= maxHp) return;
    const ratio = hp / maxHp;
    this.ctx.fillStyle = '#1a1a2e';
    this.ctx.fillRect(px, py, w, 4);
    this.ctx.fillStyle = ratio > 0.5 ? '#2ecc71' : ratio > 0.25 ? '#f39c12' : '#e74c3c';
    this.ctx.fillRect(px, py, w * ratio, 4);
  }

  drawEnemies() {
    if (!this.state.enemies) return;
    const t = this.tileSize;
    const pulse = Math.sin(this.tick * 0.15) * 0.5 + 0.5;

    this.state.enemies.forEach(enemy => {
      const { px, py } = this.worldToScreen(enemy.x, enemy.y);

      // Shadow
      this.ctx.fillStyle = 'rgba(0,0,0,0.3)';
      this.ctx.beginPath();
      this.ctx.ellipse(px + t/2, py + t - 4, 8, 3, 0, 0, Math.PI * 2);
      this.ctx.fill();

      // Body
      this.ctx.fillStyle = `hsl(0, 80%, ${40 + pulse * 15}%)`;
      this.ctx.beginPath();
      this.ctx.arc(px + t/2, py + t/2, 9, 0, Math.PI * 2);
      this.ctx.fill();

      // Skull eyes
      this.ctx.fillStyle = '#ff0';
      this.ctx.fillRect(px + t/2 - 6, py + t/2 - 3, 3, 4);
      this.ctx.fillRect(px + t/2 + 3, py + t/2 - 3, 3, 4);

      // Teeth
      this.ctx.fillStyle = '#fff';
      for (let i = 0; i < 3; i++) {
        this.ctx.fillRect(px + t/2 - 4 + i * 3, py + t/2 + 3, 2, 3);
      }

      // HP bar
      this._drawHpBar(px + 4, py - 6, t - 8, enemy.hp, enemy.maxHp);
    });
  }

  drawUnits() {
    if (!this.state.units) return;
    const t = this.tileSize;
    const myId = this.state.myId;

    this.state.units.forEach(unit => {
      if (unit.dead) return;
      const { px, py } = this.worldToScreen(unit.x, unit.y);
      const owner = this.state.players?.[unit.owner];
      const color = owner?.color || '#fff';
      const isMe = unit.owner === myId;

      // Shadow
      this.ctx.fillStyle = 'rgba(0,0,0,0.3)';
      this.ctx.beginPath();
      this.ctx.ellipse(px + t/2, py + t - 3, unit.type === 'hero' ? 11 : 8, 3, 0, 0, Math.PI * 2);
      this.ctx.fill();

      if (unit.type === 'hero') {
        // Hero glow ring (if local player)
        if (isMe) {
          const glow = Math.sin(this.tick * 0.1) * 3 + 14;
          this.ctx.strokeStyle = color;
          this.ctx.lineWidth = 2;
          this.ctx.globalAlpha = 0.4;
          this.ctx.beginPath();
          this.ctx.arc(px + t/2, py + t/2, glow, 0, Math.PI * 2);
          this.ctx.stroke();
          this.ctx.globalAlpha = 1;
        }

        // Hero body - shield shape
        this.ctx.fillStyle = color;
        this.ctx.beginPath();
        this.ctx.arc(px + t/2, py + t/2, 12, 0, Math.PI * 2);
        this.ctx.fill();
        // Inner shield
        this.ctx.fillStyle = 'rgba(255,255,255,0.25)';
        this.ctx.beginPath();
        this.ctx.arc(px + t/2, py + t/2 - 2, 6, 0, Math.PI);
        this.ctx.fill();
        // Sword icon
        this.ctx.strokeStyle = 'rgba(255,255,255,0.8)';
        this.ctx.lineWidth = 2;
        this.ctx.beginPath();
        this.ctx.moveTo(px + t/2, py + t/2 - 6);
        this.ctx.lineTo(px + t/2, py + t/2 + 6);
        this.ctx.stroke();
        this.ctx.beginPath();
        this.ctx.moveTo(px + t/2 - 4, py + t/2);
        this.ctx.lineTo(px + t/2 + 4, py + t/2);
        this.ctx.stroke();

        // Star above hero
        this.ctx.fillStyle = color;
        this.ctx.font = '10px sans-serif';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('⭐', px + t/2, py - 2);
        this.ctx.textAlign = 'left';

        // HP bar
        this._drawHpBar(px + 1, py - 10, t - 2, unit.hp, unit.maxHp);
      } else if (unit.type === 'soldier') {
        // Soldier body
        this.ctx.fillStyle = color;
        this.ctx.beginPath();
        this.ctx.arc(px + t/2, py + t/2, 8, 0, Math.PI * 2);
        this.ctx.fill();
        // Helmet
        this.ctx.fillStyle = 'rgba(255,255,255,0.3)';
        this.ctx.beginPath();
        this.ctx.arc(px + t/2, py + t/2 - 2, 5, Math.PI, 0);
        this.ctx.fill();
        // HP bar
        this._drawHpBar(px + 4, py - 7, t - 8, unit.hp, unit.maxHp);
      }
    });
  }

  drawPreview() {
    if (!this.state.previewAction) return;
    const { type, x, y } = this.state.previewAction;
    const { px, py } = this.worldToScreen(x, y);
    const t = this.tileSize;
    const me = this.state.players?.[this.state.myId] || { color: '#3af' };

    this.ctx.globalAlpha = 0.55;

    if (type === 'base') {
      this.ctx.fillStyle = me.color;
      this.ctx.fillRect(px - 2*t, py - 2*t, 5*t, 5*t);
      this.ctx.strokeStyle = me.color;
      this.ctx.lineWidth = 2;
      this.ctx.strokeRect(px - 2*t, py - 2*t, 5*t, 5*t);
      this.ctx.fillRect(px + 4, py + 8, t - 8, t - 8);
    } else if (type === 'wall') {
      this.ctx.fillStyle = '#78909c';
      this.ctx.fillRect(px + 2, py + 2, t - 4, t - 4);
    } else if (type === 'tower') {
      this.ctx.fillStyle = '#546e7a';
      this.ctx.fillRect(px + 5, py + 8, t - 10, t - 8);
      this.ctx.fillStyle = '#78909c';
      this.ctx.beginPath();
      this.ctx.moveTo(px + 8, py + 8);
      this.ctx.lineTo(px + t - 8, py + 8);
      this.ctx.lineTo(px + t - 3, py - 4);
      this.ctx.lineTo(px + 8, py - 4);
      this.ctx.closePath();
      this.ctx.fill();
    } else if (type === 'barracks') {
      this.ctx.fillStyle = '#4a4a6a';
      this.ctx.fillRect(px + 2, py + 6, t - 4, t - 6);
      this.ctx.fillStyle = me.color;
      this.ctx.beginPath();
      this.ctx.moveTo(px, py + 6);
      this.ctx.lineTo(px + t/2, py - 4);
      this.ctx.lineTo(px + t, py + 6);
      this.ctx.closePath();
      this.ctx.fill();
    }

    this.ctx.globalAlpha = 1.0;
    // Valid/invalid placement indicator
    this.ctx.strokeStyle = '#2ecc71';
    this.ctx.lineWidth = 2;
    this.ctx.setLineDash([4, 3]);
    this.ctx.strokeRect(px, py, t, t);
    this.ctx.setLineDash([]);
  }

  drawNightOverlay() {
    if (!this.state.isNight) return;
    const { width, height } = this.canvas;
    // Vignette night effect
    const gradient = this.ctx.createRadialGradient(width/2, height/2, height/4, width/2, height/2, height);
    gradient.addColorStop(0, 'rgba(0,0,20,0.15)');
    gradient.addColorStop(1, 'rgba(0,0,20,0.65)');
    this.ctx.fillStyle = gradient;
    this.ctx.fillRect(0, 0, width, height);
  }

  drawMinimap() {
    if (!this.state) return;
    const mW = 160, mH = 160;
    const { width, height } = this.canvas;
    const mX = width - mW - 12;
    const mY = height - mH - 12;
    const scale = mW / 64;

    // Background
    this.ctx.fillStyle = 'rgba(10,15,25,0.85)';
    this.ctx.strokeStyle = 'rgba(100,160,255,0.4)';
    this.ctx.lineWidth = 1.5;
    this.ctx.beginPath();
    this.ctx.roundRect(mX - 2, mY - 2, mW + 4, mH + 4, 6);
    this.ctx.fill();
    this.ctx.stroke();

    // Resources
    if (this.state.resources) {
      this.state.resources.forEach(r => {
        this.ctx.fillStyle = r.type === 'wood' ? '#2ecc71' : r.type === 'stone' ? '#95a5a6' : '#9b59b6';
        this.ctx.fillRect(mX + r.x * scale - 1, mY + r.y * scale - 1, 2, 2);
      });
    }

    // Structures
    if (this.state.structures) {
      this.state.structures.forEach(s => {
        const owner = this.state.players?.[s.owner];
        this.ctx.fillStyle = owner?.color || '#888';
        this.ctx.globalAlpha = 0.7;
        this.ctx.fillRect(mX + s.x * scale - 2, mY + s.y * scale - 2, 4, 4);
        this.ctx.globalAlpha = 1;
      });
    }

    // Players bases
    if (this.state.players) {
      Object.values(this.state.players).forEach(p => {
        if (!p.baseSpawned || !p.base) return;
        this.ctx.fillStyle = p.color;
        this.ctx.fillRect(mX + p.base.x * scale - 3, mY + p.base.y * scale - 3, 6, 6);
      });
    }

    // Enemies
    if (this.state.enemies) {
      this.state.enemies.forEach(e => {
        this.ctx.fillStyle = '#e74c3c';
        this.ctx.beginPath();
        this.ctx.arc(mX + e.x * scale, mY + e.y * scale, 1.5, 0, Math.PI * 2);
        this.ctx.fill();
      });
    }

    // Units
    if (this.state.units) {
      this.state.units.forEach(u => {
        if (u.dead) return;
        const owner = this.state.players?.[u.owner];
        this.ctx.fillStyle = owner?.color || '#fff';
        this.ctx.beginPath();
        this.ctx.arc(mX + u.x * scale, mY + u.y * scale, u.type === 'hero' ? 3 : 2, 0, Math.PI * 2);
        this.ctx.fill();
      });
    }

    // Camera viewport rect
    const vpX = this.camera.x / this.tileSize;
    const vpY = this.camera.y / this.tileSize;
    const vpW = this.canvas.width / this.tileSize;
    const vpH = this.canvas.height / this.tileSize;
    this.ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    this.ctx.lineWidth = 1;
    this.ctx.strokeRect(mX + vpX * scale, mY + vpY * scale, vpW * scale, vpH * scale);

    this.ctx.fillStyle = 'rgba(160,200,255,0.7)';
    this.ctx.font = 'bold 9px Inter, sans-serif';
    this.ctx.textAlign = 'center';
    this.ctx.fillText('MAP', mX + mW / 2, mY - 4);
    this.ctx.textAlign = 'left';
  }

  draw() {
    if (!this.state) return;
    this.tick++;

    const { width, height } = this.canvas;
    this.ctx.clearRect(0, 0, width, height);

    // Day/night body class
    if (this.state.isNight && !document.body.classList.contains('night-mode')) {
      document.body.classList.add('night-mode');
    } else if (!this.state.isNight && document.body.classList.contains('night-mode')) {
      document.body.classList.remove('night-mode');
    }

    this.drawGround();
    this.drawResources();
    this.drawBases();
    this.drawStructures();
    this.drawEnemies();
    this.drawUnits();
    this.drawParticles();
    this.drawPreview();
    this.drawNightOverlay();
    this.drawMinimap();
  }
}
