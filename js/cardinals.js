/**
 * Animated Northern Cardinal Storybook Scene
 * Renders inside the opened Christmas card illustration:
 *   1. Male red cardinal flies joyfully around the image (~5 seconds)
 *   2. Male cardinal spells out "Merry Christmas" in shimmering gold script
 *   3. Male perches on a snowy pine sprig while the tan female cardinal flies in to meet him
 *   4. Male & female cardinals nestle together and share a warm wing-wrapped hug with floating hearts
 *
 * Authentic Northern Cardinal (Cardinalis cardinalis) plumage:
 *   - Male: vibrant crimson red body/crest, stark black face mask, bright coral-orange conical beak
 *   - Female: warm buff-tan/olive-tan body, soft charcoal-gray face mask, bright coral-orange beak,
 *             and warm reddish-terracotta washes on crest, wings, and tail feathers
 */
(function () {
  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function easeInOutCubic(t) {
    t = clamp(t, 0, 1);
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function easeOutCubic(t) {
    t = clamp(t, 0, 1);
    return 1 - Math.pow(1 - t, 3);
  }

  // Smooth cubic Bezier point & tangent
  function cubicBezier(p0, p1, p2, p3, t) {
    const u = 1 - t;
    const tt = t * t;
    const uu = u * u;
    const uuu = uu * u;
    const ttt = tt * t;
    const x = uuu * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + ttt * p3.x;
    const y = uuu * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + ttt * p3.y;
    const dx = 3 * uu * (p1.x - p0.x) + 6 * u * t * (p2.x - p1.x) + 3 * tt * (p3.x - p2.x);
    const dy = 3 * uu * (p1.y - p0.y) + 6 * u * t * (p2.y - p1.y) + 3 * tt * (p3.y - p2.y);
    return { x, y, dx, dy };
  }

  class CardinalCardScene {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.width = 0;
      this.height = 0;
      this.dpr = 1;
      this.rafId = null;
      this.running = false;
      this.startTime = 0;
      this.lastTime = 0;

      this.sparkles = [];
      this.hearts = [];
      this.nextHeartAt = 12.7;
      this.sparkleAccum = 0;

      this.handleResize = this.resize.bind(this);
      window.addEventListener('resize', this.handleResize, { passive: true });
      if (typeof ResizeObserver === 'function' && canvas.parentElement) {
        this.resizeObserver = new ResizeObserver(() => this.resize());
        this.resizeObserver.observe(canvas.parentElement);
      }
    }

    resize() {
      const parent = this.canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;

      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = rect.width;
      this.height = rect.height;
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }

    start() {
      this.stop();
      this.sparkles = [];
      this.hearts = [];
      this.nextHeartAt = 12.7;
      this.sparkleAccum = 0;
      this.running = true;
      this.startTime = 0;
      this.lastTime = 0;

      this.resize();
      this.rafId = window.requestAnimationFrame((ts) => this.loop(ts));
    }

    stop() {
      this.running = false;
      if (this.rafId) {
        window.cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      if (this.width > 0 && this.height > 0) {
        this.ctx.clearRect(0, 0, this.width, this.height);
      }
    }

    spawnSparkle(x, y, warmRose = false, burst = false) {
      const speed = burst ? 26 + Math.random() * 34 : 10 + Math.random() * 20;
      const ang = Math.random() * Math.PI * 2;
      this.sparkles.push({
        x: x + (Math.random() - 0.5) * 8,
        y: y + (Math.random() - 0.5) * 8,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed - (burst ? 12 : 4),
        radius: burst ? 2.2 + Math.random() * 2.2 : 1.4 + Math.random() * 2.0,
        life: 0,
        maxLife: 0.65 + Math.random() * 0.65,
        warmRose
      });
    }

    spawnHeart(x, y) {
      this.hearts.push({
        x: x + (Math.random() - 0.5) * 20,
        y: y + (Math.random() - 0.5) * 8,
        vx: (Math.random() - 0.5) * 14,
        vy: -22 - Math.random() * 18,
        size: 6 + Math.random() * 5.5,
        phase: Math.random() * Math.PI * 2,
        life: 0,
        maxLife: 2.3 + Math.random() * 1.1,
        gold: Math.random() > 0.62
      });
    }

    /* ------------------------------------------------------------------------
       Draw a snowy evergreen pine sprig perch for the hugging cardinals
       ------------------------------------------------------------------------ */
    drawPinePerch(ctx, cx, cy, scale, alpha) {
      if (alpha <= 0.01) return;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(cx, cy);
      ctx.scale(scale, scale);

      // Soft dark grounding glow behind the branch for visibility over any scene
      const glow = ctx.createRadialGradient(0, 4, 8, 0, 4, 118);
      glow.addColorStop(0, 'rgba(10, 18, 28, 0.55)');
      glow.addColorStop(1, 'rgba(10, 18, 28, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.ellipse(0, 4, 115, 28, 0, 0, Math.PI * 2);
      ctx.fill();

      // Pine needles fanning behind branch
      ctx.lineCap = 'round';
      for (let i = -84; i <= 84; i += 10) {
        const yOff = Math.sin(i * 0.025) * 3;
        ctx.strokeStyle = i % 20 === 0 ? '#1d4d32' : '#296844';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(i, yOff);
        ctx.lineTo(i - 7, yOff - 11);
        ctx.moveTo(i, yOff);
        ctx.lineTo(i + 6, yOff + 10);
        ctx.stroke();
      }

      // Curved woody twig
      ctx.strokeStyle = '#5c3b24';
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.moveTo(-98, 7);
      ctx.quadraticCurveTo(0, -4, 98, 8);
      ctx.stroke();

      // Warm snow frosting highlight along top of twig
      ctx.strokeStyle = 'rgba(255, 252, 245, 0.85)';
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      ctx.moveTo(-88, 4.5);
      ctx.quadraticCurveTo(0, -6.2, 88, 5.5);
      ctx.stroke();

      // Tiny festive holly berries on each side of the twig
      const berries = [
        [-72, 2], [-66, 6], [-62, 1],
        [66, 2], [72, 6], [62, 6]
      ];
      for (const [bx, by] of berries) {
        ctx.fillStyle = '#c81e2c';
        ctx.beginPath();
        ctx.arc(bx, by, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 235, 235, 0.75)';
        ctx.beginPath();
        ctx.arc(bx - 1, by - 1, 1, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    /* ------------------------------------------------------------------------
       Draw an authentic Male (crimson) or Female (warm tan) Northern Cardinal
       ------------------------------------------------------------------------ */
    drawCardinal(ctx, opts) {
      const {
        x, y, scale, facing, sex,
        wingPhase = 0,
        mode = 'flying', // 'flying' | 'perched' | 'hugging'
        tilt = 0,
        hugProgress = 0,
        happyBlink = false
      } = opts;

      const isMale = sex === 'male';

      // Authentic Northern Cardinal color palette
      const colors = isMale
        ? {
            bodyMain: '#de1f2c',
            bodyHighlight: '#f53b47',
            bodyShadow: '#9e111d',
            crest: '#e01d2a',
            crestTip: '#ff424e',
            wingBase: '#b81422',
            wingTip: '#7d0d17',
            wingAccent: '#e62a37',
            tail: '#ad121e',
            tailTip: '#7d0d17',
            mask: '#141113',
            beakTop: '#f56422',
            beakBottom: '#d64912'
          }
        : {
            // Female: warm buff-tan / olive-tan body with authentic reddish washes on crest, wings & tail
            bodyMain: '#c8ab86',
            bodyHighlight: '#e2cba9',
            bodyShadow: '#967c5c',
            crest: '#b38e69',
            crestTip: '#c9503d', // soft reddish-terracotta crest wash
            wingBase: '#9c7e5d',
            wingTip: '#b84839', // warm reddish-orange wash on wing feathers
            wingAccent: '#d05b46',
            tail: '#987959',
            tailTip: '#c24d3b', // warm reddish-orange wash on tail
            mask: '#4c4540', // softer dark grayish-brown face mask
            beakTop: '#f46726', // same bright coral-orange adult cardinal bill
            beakBottom: '#d64c15'
          };

      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale * facing, scale);
      ctx.rotate(tilt * facing);

      // Subtle warm drop shadow behind bird so it stands out cleanly on every illustration
      ctx.shadowColor = 'rgba(8, 12, 20, 0.42)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 4;

      const flap = Math.sin(wingPhase);

      // 1. Far wing (visible behind torso during flight)
      if (mode === 'flying') {
        ctx.save();
        ctx.translate(2, -4);
        ctx.rotate(-0.35 - flap * 0.72);
        const farGrad = ctx.createLinearGradient(0, 0, -28, -22);
        farGrad.addColorStop(0, colors.wingBase);
        farGrad.addColorStop(1, colors.wingTip);
        ctx.fillStyle = farGrad;
        ctx.beginPath();
        ctx.moveTo(4, 0);
        ctx.quadraticCurveTo(-8, -26, -30, -18);
        ctx.quadraticCurveTo(-18, -4, -4, 4);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // 2. Long tapered Northern Cardinal tail
      ctx.save();
      const tailWag = mode === 'flying' ? flap * 0.08 : Math.sin(wingPhase * 0.35) * 0.04;
      ctx.translate(-15, 5);
      ctx.rotate((mode === 'flying' ? 0.06 : 0.36) + tailWag);
      const tailGrad = ctx.createLinearGradient(0, 0, -36, 4);
      tailGrad.addColorStop(0, colors.tail);
      tailGrad.addColorStop(0.55, colors.tail);
      tailGrad.addColorStop(1, colors.tailTip);
      ctx.fillStyle = tailGrad;
      ctx.beginPath();
      ctx.moveTo(2, -4);
      ctx.lineTo(-36, -1);
      ctx.quadraticCurveTo(-39, 4, -34, 8);
      ctx.lineTo(0, 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // 3. Tiny feet when perched or hugging
      if (mode !== 'flying') {
        ctx.save();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#5c4236';
        ctx.lineWidth = 2.1;
        ctx.lineCap = 'round';
        ctx.beginPath();
        // Left & right legs gripping perch
        ctx.moveTo(-3, 14);
        ctx.lineTo(-5, 22);
        ctx.moveTo(-5, 22);
        ctx.lineTo(-9, 23);
        ctx.moveTo(-5, 22);
        ctx.lineTo(-1, 23);

        ctx.moveTo(5, 14);
        ctx.lineTo(4, 22);
        ctx.moveTo(4, 22);
        ctx.lineTo(0, 23);
        ctx.moveTo(4, 22);
        ctx.lineTo(9, 23);
        ctx.stroke();
        ctx.restore();
      }

      // 4. Plump rounded songbird body
      const bodyGrad = ctx.createRadialGradient(5, -2, 3, 0, 2, 24);
      bodyGrad.addColorStop(0, colors.bodyHighlight);
      bodyGrad.addColorStop(0.62, colors.bodyMain);
      bodyGrad.addColorStop(1, colors.bodyShadow);
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.ellipse(0, 2, 20, 14.5, mode === 'flying' ? -0.14 : -0.25, 0, Math.PI * 2);
      ctx.fill();

      // 5. Head & Prominent Pointed Cardinal Crest
      ctx.save();
      const headLean = mode === 'hugging' ? hugProgress * 0.14 : 0;
      const headYOffset = mode === 'hugging' ? (isMale ? -11.5 : -9.2) : -10;
      const headXOffset = mode === 'hugging' ? lerp(12, 10.5, hugProgress) : 12;
      ctx.translate(headXOffset, headYOffset);
      ctx.rotate(headLean);

      // Head circle
      const headGrad = ctx.createRadialGradient(2, -3, 2, 0, 0, 13);
      headGrad.addColorStop(0, colors.bodyHighlight);
      headGrad.addColorStop(0.7, colors.bodyMain);
      headGrad.addColorStop(1, colors.bodyShadow);
      ctx.fillStyle = headGrad;
      ctx.beginPath();
      ctx.arc(0, 0, 11.2, 0, Math.PI * 2);
      ctx.fill();

      // Iconic tall pointed crest swept gracefully backward
      const crestGrad = ctx.createLinearGradient(2, -4, -13, -24);
      crestGrad.addColorStop(0, colors.crest);
      crestGrad.addColorStop(1, colors.crestTip);
      ctx.fillStyle = crestGrad;
      ctx.beginPath();
      ctx.moveTo(-5, -8);
      ctx.quadraticCurveTo(-13, -18, -11, -24);
      ctx.quadraticCurveTo(-3, -21, 5, -10);
      ctx.closePath();
      ctx.fill();

      // Secondary crest tuft for feathery silhouette
      ctx.beginPath();
      ctx.moveTo(-8, -5);
      ctx.quadraticCurveTo(-15, -13, -14, -18);
      ctx.quadraticCurveTo(-7, -15, -3, -7);
      ctx.closePath();
      ctx.fill();

      // Authentic Face Mask (stark jet-black on male, softer charcoal-gray on female)
      ctx.shadowBlur = 0;
      ctx.fillStyle = colors.mask;
      ctx.beginPath();
      ctx.moveTo(10, -4.5);
      ctx.quadraticCurveTo(4, -6.5, 1.2, -3);
      ctx.quadraticCurveTo(0.2, 1.5, 3.2, 6.2);
      ctx.quadraticCurveTo(7.2, 8.2, 10.2, 2.2);
      ctx.closePath();
      ctx.fill();

      // Stout, cone-shaped bright coral-orange cardinal beak
      // Upper mandible
      ctx.fillStyle = colors.beakTop;
      ctx.beginPath();
      ctx.moveTo(9.5, -4.4);
      ctx.quadraticCurveTo(16.5, -4.2, 21.2, -0.5);
      ctx.lineTo(9.6, 0.2);
      ctx.closePath();
      ctx.fill();
      // Lower mandible
      ctx.fillStyle = colors.beakBottom;
      ctx.beginPath();
      ctx.moveTo(9.6, 0.2);
      ctx.lineTo(19.6, 0.3);
      ctx.quadraticCurveTo(14.5, 4.0, 9.4, 3.4);
      ctx.closePath();
      ctx.fill();

      // Expressive Eye (or happy curved blink when hugging!)
      if (happyBlink) {
        ctx.strokeStyle = isMale ? '#fff3d6' : '#211c19';
        ctx.lineWidth = 1.7;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(4.8, -1.6, 2.4, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#09090b';
        ctx.beginPath();
        ctx.arc(4.8, -2.0, 2.3, 0, Math.PI * 2);
        ctx.fill();
        // Crisp bright eye catchlight
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(5.5, -2.7, 0.85, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore(); // end head

      // 6. Near Wing (flapping in flight, folded when perched, warmly wrapping forward when hugging!)
      ctx.save();
      ctx.shadowBlur = 4;

      if (mode === 'flying') {
        ctx.translate(-1, -1);
        ctx.rotate(flap * 0.95);
        const wingGrad = ctx.createLinearGradient(6, -4, -26, -24);
        wingGrad.addColorStop(0, colors.wingAccent);
        wingGrad.addColorStop(0.55, colors.wingBase);
        wingGrad.addColorStop(1, colors.wingTip);
        ctx.fillStyle = wingGrad;
        ctx.beginPath();
        ctx.moveTo(8, 1);
        ctx.quadraticCurveTo(0, -24, -24, -26);
        ctx.quadraticCurveTo(-28, -14, -18, -6);
        ctx.quadraticCurveTo(-22, 0, -10, 4);
        ctx.closePath();
        ctx.fill();

        // Feather detail lines
        ctx.strokeStyle = 'rgba(255, 240, 225, 0.28)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(-2, -4);
        ctx.lineTo(-18, -18);
        ctx.moveTo(-4, 0);
        ctx.lineTo(-17, -9);
        ctx.stroke();
      } else if (mode === 'hugging') {
        // Warm hugging wing reaching forward and wrapping gently around the partner!
        const reach = easeInOutCubic(hugProgress);
        ctx.translate(lerp(-3, 14, reach), lerp(2, 2.5, reach));
        ctx.rotate(lerp(-0.18, 0.12, reach));
        const hugGrad = ctx.createLinearGradient(-14, -6, 24, 8);
        hugGrad.addColorStop(0, colors.wingBase);
        hugGrad.addColorStop(0.55, colors.wingAccent);
        hugGrad.addColorStop(1, colors.wingTip);
        ctx.fillStyle = hugGrad;
        ctx.beginPath();
        ctx.ellipse(lerp(-2, 8, reach), 1.5, lerp(14.5, 20.5, reach), lerp(7.8, 9.2, reach), 0.08, 0, Math.PI * 2);
        ctx.fill();

        // Delicate scalloped feather lines along the hugging wing
        ctx.strokeStyle = 'rgba(255, 244, 225, 0.34)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(lerp(-2, 8, reach), 1.5, 12, -0.45, 0.75);
        ctx.stroke();
      } else {
        // Neatly folded perched wing
        const foldGrad = ctx.createLinearGradient(-16, -2, 8, 8);
        foldGrad.addColorStop(0, colors.wingTip);
        foldGrad.addColorStop(0.5, colors.wingBase);
        foldGrad.addColorStop(1, colors.wingAccent);
        ctx.fillStyle = foldGrad;
        ctx.beginPath();
        ctx.ellipse(-4, 2, 14.5, 7.6, -0.22, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore(); // end near wing
      ctx.restore(); // end bird
    }

    /* ------------------------------------------------------------------------
       Draw Luminous Calligraphic "Merry Christmas" Spelled by the Male Cardinal
       ------------------------------------------------------------------------ */
    drawSpelledGreeting(ctx, merryProgress, christmasProgress, elapsed) {
      if (merryProgress <= 0 && christmasProgress <= 0) return;

      const w = this.width;
      const h = this.height;
      const fontSize1 = Math.max(30, Math.min(Math.round(w * 0.135), 74));
      const fontSize2 = Math.max(32, Math.min(Math.round(w * 0.145), 80));
      const y1 = h * 0.225;
      const y2 = h * 0.395;

      const shimmer = 0.92 + 0.08 * Math.sin(elapsed * 2.8);

      const drawWord = (text, fontSize, cy, progress, leftPct, rightPct) => {
        if (progress <= 0) return;
        const xStart = w * leftPct;
        const xEnd = w * rightPct;
        const clipX = lerp(xStart, xEnd, clamp(progress, 0, 1));

        ctx.save();
        ctx.beginPath();
        ctx.rect(0, cy - fontSize * 1.05, clipX, fontSize * 1.9);
        ctx.clip();

        ctx.font = `400 ${fontSize}px 'Great Vibes', 'Snell Roundhand', 'Apple Chancery', 'Brush Script MT', cursive`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // Rich dark glow backdrop so gold script pops over every card painting
        ctx.save();
        ctx.shadowColor = 'rgba(10, 8, 12, 0.88)';
        ctx.shadowBlur = 16;
        ctx.shadowOffsetY = 3;
        ctx.lineWidth = Math.max(2.6, fontSize * 0.055);
        ctx.strokeStyle = 'rgba(54, 24, 10, 0.82)';
        ctx.lineJoin = 'round';
        ctx.strokeText(text, w * 0.5, cy);
        ctx.restore();

        // Warm illuminated champagne-gold fill
        const grad = ctx.createLinearGradient(0, cy - fontSize * 0.45, 0, cy + fontSize * 0.45);
        grad.addColorStop(0, '#fffbe6');
        grad.addColorStop(0.42, '#f9df94');
        grad.addColorStop(0.85, '#dfaa46');
        grad.addColorStop(1, '#fff1be');

        ctx.save();
        ctx.globalAlpha = shimmer;
        ctx.shadowColor = 'rgba(255, 224, 130, 0.65)';
        ctx.shadowBlur = 14;
        ctx.fillStyle = grad;
        ctx.fillText(text, w * 0.5, cy);
        ctx.restore();

        ctx.restore();
      };

      drawWord('Merry', fontSize1, y1, merryProgress, 0.16, 0.84);
      drawWord('Christmas', fontSize2, y2, christmasProgress, 0.08, 0.92);
    }

    drawSparkles(ctx, dt) {
      for (let i = this.sparkles.length - 1; i >= 0; i--) {
        const sp = this.sparkles[i];
        sp.life += dt;
        if (sp.life >= sp.maxLife) {
          this.sparkles.splice(i, 1);
          continue;
        }
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vy += 12 * dt;

        const p = sp.life / sp.maxLife;
        const alpha = Math.sin(p * Math.PI);
        const r = sp.radius * (1 - p * 0.4);

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = sp.warmRose ? '#ffd2c4' : '#fff2be';
        ctx.translate(sp.x, sp.y);
        // 4-point star sparkle
        ctx.beginPath();
        for (let k = 0; k < 8; k++) {
          const rad = k % 2 === 0 ? r * 2.1 : r * 0.42;
          const ang = (k * Math.PI) / 4;
          const px = Math.cos(ang) * rad;
          const py = Math.sin(ang) * rad;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    drawHearts(ctx, dt) {
      for (let i = this.hearts.length - 1; i >= 0; i--) {
        const ht = this.hearts[i];
        ht.life += dt;
        if (ht.life >= ht.maxLife) {
          this.hearts.splice(i, 1);
          continue;
        }
        ht.x += (ht.vx + Math.sin(ht.life * 3 + ht.phase) * 10) * dt;
        ht.y += ht.vy * dt;

        const p = ht.life / ht.maxLife;
        const alpha = p < 0.2 ? p / 0.2 : Math.max(0, 1 - (p - 0.2) / 0.8);
        const s = ht.size * (0.75 + 0.35 * Math.sin(p * Math.PI));

        ctx.save();
        ctx.globalAlpha = alpha * 0.92;
        ctx.translate(ht.x, ht.y);
        ctx.shadowColor = ht.gold ? 'rgba(255, 224, 130, 0.7)' : 'rgba(230, 48, 66, 0.65)';
        ctx.shadowBlur = 8;
        ctx.fillStyle = ht.gold ? '#f9df94' : '#e83044';

        ctx.beginPath();
        ctx.moveTo(0, s * 0.35);
        ctx.bezierCurveTo(-s, -s * 0.35, -s * 0.55, -s * 1.15, 0, -s * 0.42);
        ctx.bezierCurveTo(s * 0.55, -s * 1.15, s, -s * 0.35, 0, s * 0.35);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    /* ------------------------------------------------------------------------
       Compute Male Cardinal Flight Path during Phase 1 (0s -> 5.0s)
       ------------------------------------------------------------------------ */
    getMaleFlightPos(tNorm) {
      const w = this.width;
      const h = this.height;
      // Smooth 3-segment sweeping aerial tour across the whole card image
      if (tNorm < 0.34) {
        const u = tNorm / 0.34;
        return cubicBezier(
          { x: -0.06 * w, y: 0.42 * h },
          { x: 0.22 * w, y: 0.14 * h },
          { x: 0.68 * w, y: 0.16 * h },
          { x: 0.82 * w, y: 0.46 * h },
          u
        );
      }
      if (tNorm < 0.68) {
        const u = (tNorm - 0.34) / 0.34;
        return cubicBezier(
          { x: 0.82 * w, y: 0.46 * h },
          { x: 0.90 * w, y: 0.72 * h },
          { x: 0.34 * w, y: 0.76 * h },
          { x: 0.20 * w, y: 0.54 * h },
          u
        );
      }
      const u = (tNorm - 0.68) / 0.32;
      return cubicBezier(
        { x: 0.20 * w, y: 0.54 * h },
        { x: 0.08 * w, y: 0.34 * h },
        { x: 0.52 * w, y: 0.26 * h },
        { x: 0.21 * w, y: 0.225 * h },
        u
      );
    }

    loop(timestamp) {
      if (!this.running) return;
      if (!this.startTime) {
        this.startTime = timestamp;
        this.lastTime = timestamp;
      }

      if (this.width < 10 || this.height < 10) {
        this.resize();
      }

      const dt = Math.min((timestamp - this.lastTime) / 1000, 0.05);
      this.lastTime = timestamp;
      const elapsed = (timestamp - this.startTime) / 1000;

      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      ctx.clearRect(0, 0, w, h);

      const birdScale = clamp(w / 540, 0.68, 1.18);
      const perchY = h * 0.785;

      // Timeline landmarks (in seconds)
      const T_FLY_END = 5.0;
      const T_MERRY_END = 6.75;
      const T_LOOP_END = 7.25;
      const T_XMAS_END = 9.25;
      const T_MALE_LAND = 10.15;
      const T_FEMALE_START = 9.95;
      const T_FEMALE_LAND = 12.15;
      const T_HUG_DONE = 13.15;

      // 1. Spelled "Merry Christmas" progress
      let merryProgress = 0;
      let christmasProgress = 0;
      if (elapsed >= T_FLY_END) {
        merryProgress = clamp((elapsed - T_FLY_END) / (T_MERRY_END - T_FLY_END), 0, 1);
      }
      if (elapsed >= T_LOOP_END) {
        christmasProgress = clamp((elapsed - T_LOOP_END) / (T_XMAS_END - T_LOOP_END), 0, 1);
      }

      // Draw pine perch fading in gently as male approaches landing
      const perchAlpha = clamp((elapsed - (T_XMAS_END + 0.1)) / 0.85, 0, 1);
      this.drawPinePerch(ctx, w * 0.5, perchY + 22 * birdScale, birdScale, perchAlpha);

      // Draw shimmering "Merry Christmas" script
      this.drawSpelledGreeting(ctx, merryProgress, christmasProgress, elapsed);

      // 2. Compute Male Red Cardinal state
      let male = null;
      if (elapsed < T_FLY_END) {
        // Phase 1: Joyful 5-second flight around the scene
        const p = this.getMaleFlightPos(elapsed / T_FLY_END);
        const facing = p.dx >= 0 ? 1 : -1;
        const tilt = clamp(Math.atan2(p.dy, Math.abs(p.dx)) * 0.42, -0.35, 0.35);
        male = {
          x: p.x,
          y: p.y + Math.sin(elapsed * 14) * 2.5,
          facing,
          tilt,
          mode: 'flying',
          wingPhase: elapsed * 18
        };
      } else if (elapsed < T_MERRY_END) {
        // Phase 2A: Writing "Merry" left -> right
        const u = (elapsed - T_FLY_END) / (T_MERRY_END - T_FLY_END);
        const mx = lerp(w * 0.21, w * 0.81, u);
        const my = h * 0.225 + Math.sin(u * Math.PI * 5) * (h * 0.022);
        male = {
          x: mx,
          y: my,
          facing: 1,
          tilt: Math.cos(u * Math.PI * 5) * 0.12,
          mode: 'flying',
          wingPhase: elapsed * 20
        };
      } else if (elapsed < T_LOOP_END) {
        // Graceful dip to start of "Christmas"
        const u = easeInOutCubic((elapsed - T_MERRY_END) / (T_LOOP_END - T_MERRY_END));
        const p = cubicBezier(
          { x: w * 0.81, y: h * 0.225 },
          { x: w * 0.88, y: h * 0.31 },
          { x: w * 0.28, y: h * 0.31 },
          { x: w * 0.12, y: h * 0.395 },
          u
        );
        male = {
          x: p.x,
          y: p.y,
          facing: p.dx >= 0 ? 1 : -1,
          tilt: clamp(p.dy * 0.0005, -0.25, 0.25),
          mode: 'flying',
          wingPhase: elapsed * 20
        };
      } else if (elapsed < T_XMAS_END) {
        // Phase 2B: Writing "Christmas" left -> right
        const u = (elapsed - T_LOOP_END) / (T_XMAS_END - T_LOOP_END);
        const mx = lerp(w * 0.12, w * 0.89, u);
        const my = h * 0.395 + Math.sin(u * Math.PI * 7) * (h * 0.02);
        male = {
          x: mx,
          y: my,
          facing: 1,
          tilt: Math.cos(u * Math.PI * 7) * 0.11,
          mode: 'flying',
          wingPhase: elapsed * 20
        };
      } else if (elapsed < T_MALE_LAND) {
        // Swoop down gracefully to perch on the left side of the pine sprig
        const u = easeOutCubic((elapsed - T_XMAS_END) / (T_MALE_LAND - T_XMAS_END));
        const p = cubicBezier(
          { x: w * 0.89, y: h * 0.395 },
          { x: w * 0.78, y: h * 0.58 },
          { x: w * 0.56, y: h * 0.65 },
          { x: w * 0.435, y: perchY },
          u
        );
        male = {
          x: p.x,
          y: p.y,
          facing: u > 0.82 ? 1 : -1,
          tilt: (1 - u) * 0.15,
          mode: 'flying',
          wingPhase: elapsed * 18
        };
      } else if (elapsed < T_FEMALE_LAND) {
        // Perched happily looking right, waiting for the female cardinal
        male = {
          x: w * 0.435,
          y: perchY + Math.sin(elapsed * 3.2) * 1.2,
          facing: 1,
          tilt: 0,
          mode: 'perched',
          wingPhase: elapsed * 4
        };
      } else {
        // Phase 4: Step tenderly inward and hug!
        const hugP = easeInOutCubic((elapsed - T_FEMALE_LAND) / (T_HUG_DONE - T_FEMALE_LAND));
        const cuddleSway = hugP > 0.9 ? Math.sin((elapsed - T_HUG_DONE) * 2.2) * 0.045 : 0;
        const blinkCycle = (elapsed - T_HUG_DONE) % 4.2;
        const happyBlink = hugP > 0.85 && blinkCycle > 0.6 && blinkCycle < 2.2;
        male = {
          x: lerp(w * 0.435, w * 0.5 - 23.5 * birdScale, hugP),
          y: perchY - Math.sin(hugP * Math.PI) * 5,
          facing: 1,
          tilt: hugP * 0.11 + cuddleSway,
          mode: 'hugging',
          hugProgress: hugP,
          happyBlink,
          wingPhase: elapsed * 2
        };
      }

      // 3. Compute Female Tan Cardinal state
      let female = null;
      if (elapsed >= T_FEMALE_START) {
        if (elapsed < T_FEMALE_LAND) {
          // Sweeps gracefully in from the right edge to land beside the male
          const u = easeOutCubic((elapsed - T_FEMALE_START) / (T_FEMALE_LAND - T_FEMALE_START));
          const p = cubicBezier(
            { x: w * 1.09, y: h * 0.28 },
            { x: w * 0.92, y: h * 0.46 },
            { x: w * 0.72, y: h * 0.56 },
            { x: w * 0.565, y: perchY },
            u
          );
          female = {
            x: p.x,
            y: p.y + Math.sin(elapsed * 14) * 2,
            facing: -1,
            tilt: clamp(-p.dy * 0.0005, -0.25, 0.25),
            mode: 'flying',
            wingPhase: elapsed * 18 + 1.1
          };
        } else {
          // Steps tenderly inward and hugs the male cardinal!
          const hugP = easeInOutCubic((elapsed - T_FEMALE_LAND) / (T_HUG_DONE - T_FEMALE_LAND));
          const cuddleSway = hugP > 0.9 ? Math.sin((elapsed - T_HUG_DONE) * 2.2) * 0.045 : 0;
          const blinkCycle = (elapsed - T_HUG_DONE) % 4.2;
          const happyBlink = hugP > 0.85 && blinkCycle > 0.6 && blinkCycle < 2.2;
          female = {
            x: lerp(w * 0.565, w * 0.5 + 23.5 * birdScale, hugP),
            y: perchY - Math.sin(hugP * Math.PI) * 5,
            facing: -1,
            tilt: -hugP * 0.11 + cuddleSway,
            mode: 'hugging',
            hugProgress: hugP,
            happyBlink,
            wingPhase: elapsed * 2
          };
        }
      }

      // 4. Emit magical sparkles & cuddle hearts
      this.sparkleAccum += dt;
      const isWriting = (elapsed >= T_FLY_END && elapsed <= T_MERRY_END)
        || (elapsed >= T_LOOP_END && elapsed <= T_XMAS_END);

      if (male && male.mode === 'flying' && this.sparkleAccum >= (isWriting ? 0.032 : 0.055)) {
        this.sparkleAccum = 0;
        this.spawnSparkle(male.x - male.facing * 12 * birdScale, male.y + 4, false, isWriting);
      }
      if (female && female.mode === 'flying' && Math.random() < dt * 16) {
        this.spawnSparkle(female.x + 12 * birdScale, female.y + 4, true, false);
      }

      if (elapsed >= this.nextHeartAt) {
        this.spawnHeart(w * 0.5, perchY - 26 * birdScale);
        this.nextHeartAt = elapsed + 0.85 + Math.random() * 0.7;
      }

      // 5. Render particles behind/around birds + both cardinals
      this.drawSparkles(ctx, dt);

      if (male) {
        this.drawCardinal(ctx, { ...male, scale: birdScale, sex: 'male' });
      }
      if (female) {
        this.drawCardinal(ctx, { ...female, scale: birdScale, sex: 'female' });
      }

      this.drawHearts(ctx, dt);

      this.rafId = window.requestAnimationFrame((ts) => this.loop(ts));
    }
  }

  window.CardinalCardScene = CardinalCardScene;
})();
