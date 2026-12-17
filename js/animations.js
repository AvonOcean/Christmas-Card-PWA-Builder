/**
 * Magical Holiday Canvas Animation Engine
 * Renders layered falling snow, twinkling moving stars, graceful shooting stars,
 * and warm floating golden sparkles with full Retina / iPad HiDPI support.
 */
(function () {
  class HolidayAtmosphere {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.width = 0;
      this.height = 0;
      this.dpr = 1;
      this.intensity = 'gentle'; // 'gentle' (menus) | 'festive' (card preview & recipient)
      this.rafId = null;
      this.lastTime = 0;

      this.snowflakes = [];
      this.stars = [];
      this.sparkles = [];
      this.shootingStars = [];
      this.nextShootingStar = 2.5;

      this.handleResize = this.resize.bind(this);
      window.addEventListener('resize', this.handleResize, { passive: true });
      this.resize();
      this.initParticles();
    }

    setIntensity(mode) {
      if (this.intensity === mode) return;
      this.intensity = mode;
      this.initParticles();
    }

    resize() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.canvas.style.width = `${this.width}px`;
      this.canvas.style.height = `${this.height}px`;
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }

    initParticles() {
      const areaScale = Math.min(Math.max((this.width * this.height) / (1024 * 768), 0.65), 1.45);
      const isFestive = this.intensity === 'festive';

      const snowCount = Math.round((isFestive ? 95 : 48) * areaScale);
      const starCount = Math.round((isFestive ? 70 : 42) * areaScale);
      const sparkleCount = Math.round((isFestive ? 26 : 10) * areaScale);

      this.snowflakes = Array.from({ length: snowCount }, () => this.makeSnowflake(true));
      this.stars = Array.from({ length: starCount }, () => this.makeStar());
      this.sparkles = Array.from({ length: sparkleCount }, () => this.makeSparkle(true));
      this.shootingStars = [];
    }

    makeSnowflake(randomY = false) {
      const depth = Math.random(); // 0 = distant small, 1 = close larger
      return {
        x: Math.random() * this.width,
        y: randomY ? Math.random() * this.height : -10 - Math.random() * 40,
        radius: 1.2 + depth * 3.1,
        speedY: 16 + depth * 42,
        driftX: (Math.random() - 0.5) * 14,
        swayAmp: 10 + depth * 22,
        swaySpeed: 0.5 + Math.random() * 1.1,
        phase: Math.random() * Math.PI * 2,
        opacity: 0.35 + depth * 0.55,
        crystalline: depth > 0.78 && Math.random() > 0.45
      };
    }

    makeStar() {
      return {
        x: Math.random() * this.width,
        y: Math.random() * this.height * 0.78,
        radius: 0.8 + Math.random() * 1.9,
        vx: 2.2 + Math.random() * 5.0, // subtle slow star drift
        vy: -0.6 + Math.random() * 1.2,
        twinkleSpeed: 1.2 + Math.random() * 2.6,
        phase: Math.random() * Math.PI * 2,
        goldTint: Math.random() > 0.45
      };
    }

    makeSparkle(randomY = false) {
      return {
        x: Math.random() * this.width,
        y: randomY ? Math.random() * this.height : this.height + 10 + Math.random() * 30,
        radius: 1.4 + Math.random() * 2.8,
        speedY: 8 + Math.random() * 18,
        swayAmp: 8 + Math.random() * 16,
        phase: Math.random() * Math.PI * 2,
        twinkleSpeed: 1.5 + Math.random() * 2.5,
        opacity: 0.25 + Math.random() * 0.45
      };
    }

    spawnShootingStar() {
      const startX = Math.random() * this.width * 0.75 + this.width * 0.1;
      const startY = Math.random() * this.height * 0.28 + 20;
      const angle = Math.PI * (0.14 + Math.random() * 0.12);
      const speed = 360 + Math.random() * 240;
      this.shootingStars.push({
        x: startX,
        y: startY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        length: 65 + Math.random() * 75,
        life: 0,
        maxLife: 0.85 + Math.random() * 0.45
      });
    }

    drawFourPointStar(ctx, x, y, r, color, alpha) {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.beginPath();
      const inner = r * 0.28;
      for (let i = 0; i < 8; i++) {
        const rad = i % 2 === 0 ? r * 1.9 : inner;
        const ang = (i * Math.PI) / 4;
        const px = x + Math.cos(ang) * rad;
        const py = y + Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    drawCrystalFlake(ctx, x, y, r, alpha) {
      ctx.save();
      ctx.translate(x, y);
      ctx.strokeStyle = `rgba(255, 252, 245, ${alpha})`;
      ctx.lineWidth = 0.9;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(-r, 0);
        ctx.lineTo(r, 0);
        ctx.stroke();
        ctx.rotate(Math.PI / 3);
      }
      ctx.restore();
    }

    step(timestamp) {
      if (!this.lastTime) this.lastTime = timestamp;
      const dt = Math.min((timestamp - this.lastTime) / 1000, 0.05);
      this.lastTime = timestamp;
      const t = timestamp / 1000;

      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.width, this.height);

      // 1. Drifting twinkling stars
      for (const s of this.stars) {
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        if (s.x > this.width + 10) s.x = -10;
        if (s.y < -10) s.y = this.height * 0.78;
        if (s.y > this.height * 0.82) s.y = -10;

        const twinkle = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * s.twinkleSpeed + s.phase));
        const color = s.goldTint ? '#ffe9a8' : '#eef5ff';
        if (s.radius > 1.75) {
          this.drawFourPointStar(ctx, s.x, s.y, s.radius, color, twinkle * 0.9);
        } else {
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
          ctx.fillStyle = s.goldTint
            ? `rgba(255, 233, 168, ${twinkle * 0.85})`
            : `rgba(235, 244, 255, ${twinkle * 0.8})`;
          ctx.fill();
        }
      }

      // 2. Shooting stars
      this.nextShootingStar -= dt;
      if (this.nextShootingStar <= 0) {
        this.spawnShootingStar();
        this.nextShootingStar = this.intensity === 'festive'
          ? 2.8 + Math.random() * 3.8
          : 5.5 + Math.random() * 5.0;
      }

      for (let i = this.shootingStars.length - 1; i >= 0; i--) {
        const st = this.shootingStars[i];
        st.life += dt;
        st.x += st.vx * dt;
        st.y += st.vy * dt;

        const progress = st.life / st.maxLife;
        if (progress >= 1) {
          this.shootingStars.splice(i, 1);
          continue;
        }
        const alpha = Math.sin(progress * Math.PI);
        const speed = Math.hypot(st.vx, st.vy);
        const tailX = st.x - (st.vx / speed) * st.length;
        const tailY = st.y - (st.vy / speed) * st.length;

        const grad = ctx.createLinearGradient(st.x, st.y, tailX, tailY);
        grad.addColorStop(0, `rgba(255, 246, 208, ${alpha * 0.95})`);
        grad.addColorStop(0.35, `rgba(255, 224, 150, ${alpha * 0.45})`);
        grad.addColorStop(1, 'rgba(255, 224, 150, 0)');

        ctx.strokeStyle = grad;
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(st.x, st.y);
        ctx.lineTo(tailX, tailY);
        ctx.stroke();

        this.drawFourPointStar(ctx, st.x, st.y, 2.6, '#fff8db', alpha);
      }

      // 3. Warm floating golden sparkles
      for (const sp of this.sparkles) {
        sp.y -= sp.speedY * dt;
        const sx = sp.x + Math.sin(t * 0.9 + sp.phase) * sp.swayAmp;
        if (sp.y < -15) {
          Object.assign(sp, this.makeSparkle(false));
        }
        const glow = sp.opacity * (0.45 + 0.55 * Math.sin(t * sp.twinkleSpeed + sp.phase));
        const radGrad = ctx.createRadialGradient(sx, sp.y, 0, sx, sp.y, sp.radius * 3.2);
        radGrad.addColorStop(0, `rgba(255, 224, 140, ${glow})`);
        radGrad.addColorStop(0.5, `rgba(244, 190, 95, ${glow * 0.35})`);
        radGrad.addColorStop(1, 'rgba(244, 190, 95, 0)');
        ctx.fillStyle = radGrad;
        ctx.beginPath();
        ctx.arc(sx, sp.y, sp.radius * 3.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Layered falling snowflakes
      for (const f of this.snowflakes) {
        f.y += f.speedY * dt;
        f.x += f.driftX * dt;
        const drawX = f.x + Math.sin(t * f.swaySpeed + f.phase) * f.swayAmp;

        if (f.y > this.height + 16) {
          Object.assign(f, this.makeSnowflake(false));
        }
        if (f.x < -30) f.x = this.width + 30;
        if (f.x > this.width + 30) f.x = -30;

        if (f.crystalline) {
          this.drawCrystalFlake(ctx, drawX, f.y, f.radius * 1.45, f.opacity);
        } else {
          const snowGrad = ctx.createRadialGradient(drawX, f.y, 0, drawX, f.y, f.radius * 1.4);
          snowGrad.addColorStop(0, `rgba(255, 255, 255, ${f.opacity})`);
          snowGrad.addColorStop(0.6, `rgba(240, 248, 255, ${f.opacity * 0.55})`);
          snowGrad.addColorStop(1, 'rgba(240, 248, 255, 0)');
          ctx.fillStyle = snowGrad;
          ctx.beginPath();
          ctx.arc(drawX, f.y, f.radius * 1.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      this.rafId = window.requestAnimationFrame((ts) => this.step(ts));
    }

    start() {
      if (this.rafId) return;
      this.lastTime = 0;
      this.rafId = window.requestAnimationFrame((ts) => this.step(ts));
    }

    stop() {
      if (this.rafId) {
        window.cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }
  }

  window.HolidayAtmosphere = HolidayAtmosphere;
})();
