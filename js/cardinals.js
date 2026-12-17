/**
 * Animated Northern Cardinal Family Storybook Scene
 * Renders inside the opened Christmas card illustration:
 *   1. Male bright-red cardinal flies joyfully around the image (~7 seconds)
 *   2. Male cardinal spells out "Merry Christmas" in shimmering gold calligraphy
 *   3. Male perches on a snow-dusted pine sprig while the tan female cardinal flies in to meet him
 *   4. Male & female nestle together and share a warm wing-wrapped hug with floating hearts
 *   5. Both parents sit up tall and chirp (with animated beaks & musical notes) to call their babies
 *   6. Ten fluffy baby cardinals fly in from both sides and sit cozily next to Mom and Dad
 *
 * Authentic Northern Cardinal (Cardinalis cardinalis) plumage:
 *   - Male: vibrant crimson-red body/crest, sharp jet-black face mask, coral-orange conical beak
 *   - Female: warm buff-tan/olive-tan body, soft charcoal-gray face mask, coral-orange beak,
 *             and reddish-terracotta washes on crest, wings, and tail feathers
 *   - Juvenile / Baby: smaller fluffy warm buff-tan plumage, tiny cute crest, subtle warm reddish
 *             wing/tail tint, and authentic dark grayish-black juvenile beak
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

  // Define the 10 baby cardinals: 5 perched left of Dad, 5 perched right of Mom
  function createBabyConfigs() {
    const babies = [];
    // Order alternates left & right inward-outward so they fill in naturally from both sides
    const slots = [
      { side: -1, idx: 0, delay: 0.0,  entryY: 0.24, warmTint: 0.25 },
      { side:  1, idx: 0, delay: 0.24, entryY: 0.22, warmTint: 0.45 },
      { side: -1, idx: 1, delay: 0.48, entryY: 0.34, warmTint: 0.55 },
      { side:  1, idx: 1, delay: 0.72, entryY: 0.30, warmTint: 0.20 },
      { side: -1, idx: 2, delay: 0.98, entryY: 0.18, warmTint: 0.40 },
      { side:  1, idx: 2, delay: 1.22, entryY: 0.26, warmTint: 0.60 },
      { side: -1, idx: 3, delay: 1.48, entryY: 0.40, warmTint: 0.30 },
      { side:  1, idx: 3, delay: 1.72, entryY: 0.38, warmTint: 0.50 },
      { side: -1, idx: 4, delay: 1.98, entryY: 0.28, warmTint: 0.45 },
      { side:  1, idx: 4, delay: 2.24, entryY: 0.20, warmTint: 0.35 }
    ];

    slots.forEach((s, n) => {
      babies.push({
        id: n,
        side: s.side, // -1 = left of male (faces right), +1 = right of female (faces left)
        slotIdx: s.idx,
        offsetX: s.side * (59 + s.idx * 31),
        startOffset: s.delay,
        flightDur: 1.75 + (n % 3) * 0.14,
        entryY: s.entryY,
        warmTint: s.warmTint,
        bobPhase: n * 0.85,
        chirpPhase: n * 1.37
      });
    });
    return babies;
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

      this.babies = createBabyConfigs();
      this.sparkles = [];
      this.hearts = [];
      this.chirpNotes = [];
      this.cardinalCallPlayed = false;
      this.nextHeartAt = 14.8;
      this.nextChirpNoteAt = 18.0;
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
      this.chirpNotes = [];
      this.cardinalCallPlayed = false;
      this.nextHeartAt = 14.8;
      this.nextChirpNoteAt = 18.0;
      this.sparkleAccum = 0;
      this.running = true;
      this.startTime = 0;
      this.lastTime = 0;

      this.resize();
      this.rafId = window.requestAnimationFrame((ts) => this.loop(ts));
    }

    stop() {
      this.running = false;
      this.cardinalCallPlayed = false;
      if (window.HolidayMusicBox && typeof window.HolidayMusicBox.stopCardinalCall === 'function') {
        window.HolidayMusicBox.stopCardinalCall();
      }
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
        radius: burst ? 2.2 + Math.random() * 2.2 : 1.3 + Math.random() * 1.8,
        life: 0,
        maxLife: 0.6 + Math.random() * 0.65,
        warmRose
      });
    }

    spawnHeart(x, y) {
      this.hearts.push({
        x: x + (Math.random() - 0.5) * 22,
        y: y + (Math.random() - 0.5) * 8,
        vx: (Math.random() - 0.5) * 14,
        vy: -22 - Math.random() * 18,
        size: 6 + Math.random() * 5,
        phase: Math.random() * Math.PI * 2,
        life: 0,
        maxLife: 2.3 + Math.random() * 1.0,
        gold: Math.random() > 0.6
      });
    }

    spawnChirpNote(x, y, dirX = 0) {
      const symbols = ['♪', '♫', '♪'];
      this.chirpNotes.push({
        x,
        y,
        vx: dirX * (10 + Math.random() * 14) + (Math.random() - 0.5) * 10,
        vy: -26 - Math.random() * 16,
        symbol: symbols[Math.floor(Math.random() * symbols.length)],
        size: 13 + Math.random() * 6,
        phase: Math.random() * Math.PI * 2,
        life: 0,
        maxLife: 1.35 + Math.random() * 0.45
      });
    }

    // Helper: y offset along the gentle arched snowy pine twig at local x
    getTwigArcY(localX) {
      // Matches quadraticCurveTo from (-212, 9) through (0, -5) to (212, 9)
      const norm = clamp(localX / 212, -1, 1);
      return -5 + 14 * norm * norm;
    }

    /* ------------------------------------------------------------------------
       Draw Wide Snowy Evergreen Pine Branch for the Full Cardinal Family
       ------------------------------------------------------------------------ */
    drawPinePerch(ctx, cx, cy, scale, alpha) {
      if (alpha <= 0.01) return;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(cx, cy);
      ctx.scale(scale, scale);

      // Soft dark grounding aura so the branch & all 12 birds pop cleanly on every theme
      const glow = ctx.createRadialGradient(0, 4, 15, 0, 4, 235);
      glow.addColorStop(0, 'rgba(8, 16, 26, 0.6)');
      glow.addColorStop(0.7, 'rgba(8, 16, 26, 0.34)');
      glow.addColorStop(1, 'rgba(8, 16, 26, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.ellipse(0, 5, 232, 34, 0, 0, Math.PI * 2);
      ctx.fill();

      // Pine needles fanning behind the branch
      ctx.lineCap = 'round';
      for (let x = -202; x <= 202; x += 11) {
        const y = this.getTwigArcY(x);
        ctx.strokeStyle = Math.abs(x) % 22 < 11 ? '#1c4d31' : '#2a6b46';
        ctx.lineWidth = 2.3;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - 6, y - 10);
        ctx.moveTo(x, y);
        ctx.lineTo(x + 6, y + 10);
        ctx.stroke();
      }

      // Main woody pine branch
      ctx.strokeStyle = '#5a3922';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(-212, 9);
      ctx.quadraticCurveTo(0, -19, 212, 9);
      ctx.stroke();

      // Snow frosting along the top edge of the branch
      ctx.strokeStyle = 'rgba(255, 252, 246, 0.88)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-204, 6.4);
      ctx.quadraticCurveTo(0, -21.2, 204, 6.4);
      ctx.stroke();

      // Festive holly berry clusters at each end
      const berries = [
        [-198, 5], [-192, 9], [-188, 4],
        [192, 5], [198, 9], [187, 8]
      ];
      for (const [bx, by] of berries) {
        ctx.fillStyle = '#c81e2c';
        ctx.beginPath();
        ctx.arc(bx, by, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 235, 235, 0.78)';
        ctx.beginPath();
        ctx.arc(bx - 1, by - 1, 1, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    /* ------------------------------------------------------------------------
       Draw Male (red), Female (warm tan), or Baby (fluffy fawn-tan) Cardinal
       ------------------------------------------------------------------------ */
    drawCardinal(ctx, opts) {
      const {
        x, y, scale, facing, sex,
        wingPhase = 0,
        mode = 'flying', // 'flying' | 'perched' | 'hugging' | 'chirping'
        tilt = 0,
        hugProgress = 0,
        happyBlink = false,
        chirpOpen = 0,
        headTiltUp = 0
      } = opts;

      const isMale = sex === 'male';
      const isRedBaby = sex === 'baby-red';
      const isTanBaby = sex === 'baby-tan' || sex === 'baby';
      const isBaby = isRedBaby || isTanBaby;

      let colors;
      if (isMale || isRedBaby) {
        // Brilliant crimson-red plumage (adult male & red baby cardinals on the left)
        colors = {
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
        };
      } else if (isTanBaby) {
        // Tan baby Northern Cardinals on the right: fluffy warm fawn-tan with subtle rosy tint & dark baby beak
        colors = {
          bodyMain: '#d2b692',
          bodyHighlight: '#ead5b8',
          bodyShadow: '#a38767',
          crest: '#be9d79',
          crestTip: '#ca6a54',
          wingBase: '#a88967',
          wingTip: '#bf5e4a',
          wingAccent: '#d17860',
          tail: '#a38564',
          tailTip: '#be5b48',
          mask: '#5c524a',
          beakTop: '#564d48',
          beakBottom: '#3c3531'
        };
      } else {
        // Female: warm buff-tan / olive-tan body with authentic reddish washes & coral-orange bill
        colors = {
          bodyMain: '#c8ab86',
          bodyHighlight: '#e2cba9',
          bodyShadow: '#967c5c',
          crest: '#b38e69',
          crestTip: '#c9503d',
          wingBase: '#9c7e5d',
          wingTip: '#b84839',
          wingAccent: '#d05b46',
          tail: '#987959',
          tailTip: '#c24d3b',
          mask: '#4c4540',
          beakTop: '#f46726',
          beakBottom: '#d64c15'
        };
      }

      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale * facing, scale);
      ctx.rotate(tilt * facing);

      ctx.shadowColor = 'rgba(8, 12, 20, 0.42)';
      ctx.shadowBlur = isBaby ? 7 : 10;
      ctx.shadowOffsetY = 3.5;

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

      // 2. Long tapered Northern Cardinal tail (slightly shorter & cuter on babies)
      ctx.save();
      const tailWag = mode === 'flying' ? flap * 0.08 : Math.sin(wingPhase * 0.35) * 0.04;
      const tailLen = isBaby ? -25 : -36;
      ctx.translate(-15, 5);
      ctx.rotate((mode === 'flying' ? 0.06 : 0.36) + tailWag);
      const tailGrad = ctx.createLinearGradient(0, 0, tailLen, 4);
      tailGrad.addColorStop(0, colors.tail);
      tailGrad.addColorStop(0.55, colors.tail);
      tailGrad.addColorStop(1, colors.tailTip);
      ctx.fillStyle = tailGrad;
      ctx.beginPath();
      ctx.moveTo(2, -4);
      ctx.lineTo(tailLen, -1);
      ctx.quadraticCurveTo(tailLen - 3, 4, tailLen + 2, 8);
      ctx.lineTo(0, 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // 3. Tiny feet when perched / hugging / chirping
      if (mode !== 'flying') {
        ctx.save();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#5c4236';
        ctx.lineWidth = isBaby ? 2.4 : 2.1;
        ctx.lineCap = 'round';
        ctx.beginPath();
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

      // 4. Plump rounded songbird body (extra fluffy on babies!)
      const bodyGrad = ctx.createRadialGradient(5, -2, 3, 0, 2, 24);
      bodyGrad.addColorStop(0, colors.bodyHighlight);
      bodyGrad.addColorStop(0.62, colors.bodyMain);
      bodyGrad.addColorStop(1, colors.bodyShadow);
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      const bodyRx = isBaby ? 18.5 : 20;
      const bodyRy = isBaby ? 15.5 : 14.5;
      const bodyTilt = mode === 'flying' ? -0.14 : (mode === 'chirping' ? -0.36 : -0.25);
      ctx.ellipse(0, 2, bodyRx, bodyRy, bodyTilt, 0, Math.PI * 2);
      ctx.fill();

      // 5. Head & Prominent Pointed Cardinal Crest
      ctx.save();
      const headLean = mode === 'hugging'
        ? hugProgress * 0.14
        : (mode === 'chirping' ? -0.24 - headTiltUp * 0.12 : -headTiltUp * 0.12);
      const headYOffset = mode === 'hugging'
        ? (isMale ? -11.5 : -9.2)
        : (mode === 'chirping' ? -13.2 : -10);
      const headXOffset = mode === 'hugging'
        ? lerp(12, 10.5, hugProgress)
        : (mode === 'chirping' ? 10.5 : 12);
      ctx.translate(headXOffset, headYOffset);
      ctx.rotate(headLean);

      const headRadius = isBaby ? 12.0 : 11.2;
      const headGrad = ctx.createRadialGradient(2, -3, 2, 0, 0, headRadius + 2);
      headGrad.addColorStop(0, colors.bodyHighlight);
      headGrad.addColorStop(0.7, colors.bodyMain);
      headGrad.addColorStop(1, colors.bodyShadow);
      ctx.fillStyle = headGrad;
      ctx.beginPath();
      ctx.arc(0, 0, headRadius, 0, Math.PI * 2);
      ctx.fill();

      // Iconic tall pointed cardinal crest (perks higher when sitting up & chirping!)
      const crestH = isBaby ? -19 : (mode === 'chirping' ? -26.5 : -24);
      const crestGrad = ctx.createLinearGradient(2, -4, -13, crestH);
      crestGrad.addColorStop(0, colors.crest);
      crestGrad.addColorStop(1, colors.crestTip);
      ctx.fillStyle = crestGrad;
      ctx.beginPath();
      ctx.moveTo(-5, -8);
      ctx.quadraticCurveTo(-13, crestH + 6, -11, crestH);
      ctx.quadraticCurveTo(-3, crestH + 3, 5, -10);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(-8, -5);
      ctx.quadraticCurveTo(-15, crestH + 10, -14, crestH + 6);
      ctx.quadraticCurveTo(-7, crestH + 8, -3, -7);
      ctx.closePath();
      ctx.fill();

      // Authentic Face Mask
      ctx.shadowBlur = 0;
      ctx.fillStyle = colors.mask;
      ctx.beginPath();
      ctx.moveTo(10, -4.5);
      ctx.quadraticCurveTo(4, -6.5, 1.2, -3);
      ctx.quadraticCurveTo(0.2, 1.5, 3.2, 6.2);
      ctx.quadraticCurveTo(7.2, 8.2, 10.2, 2.2);
      ctx.closePath();
      ctx.fill();

      // Animated Stout Conical Cardinal Beak (opens visibly when chirping!)
      const beakAngle = clamp(chirpOpen, 0, 1) * 0.34;
      const beakLen = isBaby ? 17.5 : 21.2;

      // Warm dark inner mouth visible when chirping
      if (beakAngle > 0.04) {
        ctx.fillStyle = '#5c141c';
        ctx.beginPath();
        ctx.moveTo(9.4, -2.5);
        ctx.lineTo(15.5, -0.2);
        ctx.lineTo(9.4, 2.5);
        ctx.closePath();
        ctx.fill();
      }

      // Upper mandible
      ctx.save();
      ctx.translate(9.5, -0.2);
      ctx.rotate(-beakAngle);
      ctx.fillStyle = colors.beakTop;
      ctx.beginPath();
      ctx.moveTo(0, -4.2);
      ctx.quadraticCurveTo((beakLen - 9.5) * 0.6, -4.0, beakLen - 9.5, -0.3);
      ctx.lineTo(0, 0.4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Lower mandible
      ctx.save();
      ctx.translate(9.5, 0.2);
      ctx.rotate(beakAngle * 0.9);
      ctx.fillStyle = colors.beakBottom;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(beakLen - 11.1, 0.2);
      ctx.quadraticCurveTo((beakLen - 9.5) * 0.48, 3.8, -0.1, 3.2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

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
        ctx.arc(4.8, -2.0, isBaby ? 2.7 : 2.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(5.5, -2.8, isBaby ? 1.05 : 0.85, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore(); // end head

      // 6. Near Wing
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

        ctx.strokeStyle = 'rgba(255, 240, 225, 0.28)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(-2, -4);
        ctx.lineTo(-18, -18);
        ctx.moveTo(-4, 0);
        ctx.lineTo(-17, -9);
        ctx.stroke();
      } else if (mode === 'hugging') {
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

        ctx.strokeStyle = 'rgba(255, 244, 225, 0.34)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(lerp(-2, 8, reach), 1.5, 12, -0.45, 0.75);
        ctx.stroke();
      } else {
        // Neatly folded wing (slightly perky flutter when chirping!)
        const perk = mode === 'chirping' ? -0.1 * chirpOpen : 0;
        const foldGrad = ctx.createLinearGradient(-16, -2, 8, 8);
        foldGrad.addColorStop(0, colors.wingTip);
        foldGrad.addColorStop(0.5, colors.wingBase);
        foldGrad.addColorStop(1, colors.wingAccent);
        ctx.fillStyle = foldGrad;
        ctx.beginPath();
        ctx.ellipse(-4, 2, 14.5, 7.6, -0.22 + perk, 0, Math.PI * 2);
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
      const y1 = h * 0.22;
      const y2 = h * 0.385;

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

        ctx.save();
        ctx.shadowColor = 'rgba(10, 8, 12, 0.88)';
        ctx.shadowBlur = 16;
        ctx.shadowOffsetY = 3;
        ctx.lineWidth = Math.max(2.6, fontSize * 0.055);
        ctx.strokeStyle = 'rgba(54, 24, 10, 0.82)';
        ctx.lineJoin = 'round';
        ctx.strokeText(text, w * 0.5, cy);
        ctx.restore();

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

    drawChirpNotes(ctx, dt) {
      for (let i = this.chirpNotes.length - 1; i >= 0; i--) {
        const cn = this.chirpNotes[i];
        cn.life += dt;
        if (cn.life >= cn.maxLife) {
          this.chirpNotes.splice(i, 1);
          continue;
        }
        cn.x += (cn.vx + Math.sin(cn.life * 4.5 + cn.phase) * 8) * dt;
        cn.y += cn.vy * dt;

        const p = cn.life / cn.maxLife;
        const alpha = p < 0.18 ? p / 0.18 : Math.max(0, 1 - (p - 0.18) / 0.82);

        ctx.save();
        ctx.globalAlpha = alpha * 0.96;
        ctx.font = `700 ${Math.round(cn.size)}px 'Plus Jakarta Sans', sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = 'rgba(12, 8, 6, 0.85)';
        ctx.shadowBlur = 6;
        ctx.fillStyle = '#fff3be';
        ctx.fillText(cn.symbol, cn.x, cn.y);
        ctx.restore();
      }
    }

    /* ------------------------------------------------------------------------
       Male Cardinal 7-Second Extended Aerial Flight Path (0.0s -> 7.0s)
       ------------------------------------------------------------------------ */
    getMaleFlightPos(tNorm) {
      const w = this.width;
      const h = this.height;

      if (tNorm < 0.25) {
        const u = tNorm / 0.25;
        return cubicBezier(
          { x: -0.06 * w, y: 0.44 * h },
          { x: 0.20 * w, y: 0.12 * h },
          { x: 0.66 * w, y: 0.14 * h },
          { x: 0.84 * w, y: 0.40 * h },
          u
        );
      }
      if (tNorm < 0.50) {
        const u = (tNorm - 0.25) / 0.25;
        return cubicBezier(
          { x: 0.84 * w, y: 0.40 * h },
          { x: 0.92 * w, y: 0.70 * h },
          { x: 0.36 * w, y: 0.78 * h },
          { x: 0.16 * w, y: 0.56 * h },
          u
        );
      }
      if (tNorm < 0.76) {
        const u = (tNorm - 0.50) / 0.26;
        return cubicBezier(
          { x: 0.16 * w, y: 0.56 * h },
          { x: 0.08 * w, y: 0.28 * h },
          { x: 0.58 * w, y: 0.22 * h },
          { x: 0.78 * w, y: 0.54 * h },
          u
        );
      }
      const u = (tNorm - 0.76) / 0.24;
      return cubicBezier(
        { x: 0.78 * w, y: 0.54 * h },
        { x: 0.72 * w, y: 0.72 * h },
        { x: 0.30 * w, y: 0.44 * h },
        { x: 0.21 * w, y: 0.22 * h },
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

      // Sized so Dad + Mom + all 10 baby cardinals fit comfortably across the snowy pine branch
      const birdScale = clamp(w / 520, 0.58, 1.12);
      const babyScale = birdScale * 0.55;
      const perchBaseY = h * 0.79;

      // Choreography timeline (seconds)
      const T_FLY_END = 7.0;        // Male flies for ~7 seconds
      const T_MERRY_END = 8.75;     // Male writes "Merry"
      const T_LOOP_END = 9.25;      // Smooth loop to second line
      const T_XMAS_END = 11.25;     // Male writes "Christmas"
      const T_MALE_LAND = 12.15;    // Male perches on snowy pine branch
      const T_FEMALE_START = 11.95; // Tan female cardinal flies in from right
      const T_FEMALE_LAND = 14.15;  // Female lands beside male
      const T_HUG_DONE = 15.15;     // Full cozy hug achieved
      const T_SITUP_START = 17.45;  // Parents release hug & sit up tall
      const T_CHIRP_START = 18.00;  // Male sounds authentic Northern Cardinal call (3s before babies!)
      const T_CHIRP_END = 20.85;    // End of ~2.85s Northern Cardinal song phrase
      const T_BABIES_START = 21.00; // Exactly 3.0s after call starts, the 10 baby cardinals fly in!

      // Trigger the audible authentic male Northern Cardinal call once right at T_CHIRP_START
      if (elapsed >= T_CHIRP_START && !this.cardinalCallPlayed) {
        this.cardinalCallPlayed = true;
        if (window.HolidayMusicBox && typeof window.HolidayMusicBox.playCardinalCall === 'function') {
          window.HolidayMusicBox.playCardinalCall();
        }
      }

      // Compute exact beak lip-sync openness matching the scheduled Northern Cardinal call notes
      const getMaleCallBeak = (callElapsed) => {
        if (callElapsed < 0 || callElapsed > 2.75) return 0;
        const notes = [
          [0.0, 0.27], [0.36, 0.63], [0.72, 0.99],
          [1.20, 1.35], [1.40, 1.55], [1.60, 1.75], [1.80, 1.95], [2.00, 2.15],
          [2.34, 2.41], [2.50, 2.58]
        ];
        for (const [s, e] of notes) {
          if (callElapsed >= s && callElapsed <= e) {
            return Math.sin(((callElapsed - s) / (e - s)) * Math.PI);
          }
        }
        return 0;
      };

      // 1. Spelled "Merry Christmas" progress
      let merryProgress = 0;
      let christmasProgress = 0;
      if (elapsed >= T_FLY_END) {
        merryProgress = clamp((elapsed - T_FLY_END) / (T_MERRY_END - T_FLY_END), 0, 1);
      }
      if (elapsed >= T_LOOP_END) {
        christmasProgress = clamp((elapsed - T_LOOP_END) / (T_XMAS_END - T_LOOP_END), 0, 1);
      }

      // Draw wide snow-dusted evergreen pine branch fading in as male approaches landing
      const perchAlpha = clamp((elapsed - (T_XMAS_END + 0.1)) / 0.85, 0, 1);
      const twigCenterY = perchBaseY + 22 * birdScale;
      this.drawPinePerch(ctx, w * 0.5, twigCenterY, birdScale, perchAlpha);

      // Draw shimmering "Merry Christmas" script
      this.drawSpelledGreeting(ctx, merryProgress, christmasProgress, elapsed);

      // Helper: exact perched Y for a bird at localX so feet rest squarely on the arched twig
      const perchedYAt = (localX, sc) => twigCenterY + this.getTwigArcY(localX) * birdScale - 22 * sc;

      // 2. Compute Male Red Cardinal state
      let male = null;
      if (elapsed < T_FLY_END) {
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
        const u = (elapsed - T_FLY_END) / (T_MERRY_END - T_FLY_END);
        const mx = lerp(w * 0.21, w * 0.81, u);
        const my = h * 0.22 + Math.sin(u * Math.PI * 5) * (h * 0.022);
        male = {
          x: mx,
          y: my,
          facing: 1,
          tilt: Math.cos(u * Math.PI * 5) * 0.12,
          mode: 'flying',
          wingPhase: elapsed * 20
        };
      } else if (elapsed < T_LOOP_END) {
        const u = easeInOutCubic((elapsed - T_MERRY_END) / (T_LOOP_END - T_MERRY_END));
        const p = cubicBezier(
          { x: w * 0.81, y: h * 0.22 },
          { x: w * 0.88, y: h * 0.305 },
          { x: w * 0.28, y: h * 0.305 },
          { x: w * 0.12, y: h * 0.385 },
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
        const u = (elapsed - T_LOOP_END) / (T_XMAS_END - T_LOOP_END);
        const mx = lerp(w * 0.12, w * 0.89, u);
        const my = h * 0.385 + Math.sin(u * Math.PI * 7) * (h * 0.02);
        male = {
          x: mx,
          y: my,
          facing: 1,
          tilt: Math.cos(u * Math.PI * 7) * 0.11,
          mode: 'flying',
          wingPhase: elapsed * 20
        };
      } else if (elapsed < T_MALE_LAND) {
        const u = easeOutCubic((elapsed - T_XMAS_END) / (T_MALE_LAND - T_XMAS_END));
        const targetLocalX = -34;
        const p = cubicBezier(
          { x: w * 0.89, y: h * 0.385 },
          { x: w * 0.78, y: h * 0.56 },
          { x: w * 0.56, y: h * 0.64 },
          { x: w * 0.5 + targetLocalX * birdScale, y: perchedYAt(targetLocalX, birdScale) },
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
        const localX = -34;
        male = {
          x: w * 0.5 + localX * birdScale,
          y: perchedYAt(localX, birdScale) + Math.sin(elapsed * 3.2) * 1.1,
          facing: 1,
          tilt: 0,
          mode: 'perched',
          wingPhase: elapsed * 4
        };
      } else if (elapsed < T_SITUP_START) {
        // Cozy wing-wrapped hug with Female!
        const hugP = easeInOutCubic((elapsed - T_FEMALE_LAND) / (T_HUG_DONE - T_FEMALE_LAND));
        const cuddleSway = hugP > 0.9 ? Math.sin((elapsed - T_HUG_DONE) * 2.2) * 0.04 : 0;
        const blinkCycle = (elapsed - T_HUG_DONE) % 3.4;
        const happyBlink = hugP > 0.82 && blinkCycle > 0.3 && blinkCycle < 1.9;
        const localX = lerp(-34, -23.5, hugP);
        male = {
          x: w * 0.5 + localX * birdScale,
          y: perchedYAt(localX, birdScale) - Math.sin(hugP * Math.PI) * 4,
          facing: 1,
          tilt: hugP * 0.11 + cuddleSway,
          mode: 'hugging',
          hugProgress: hugP,
          happyBlink,
          wingPhase: elapsed * 2
        };
      } else if (elapsed < T_CHIRP_END) {
        // Sit up tall & sing the true Northern Cardinal call to summon the 10 baby cardinals!
        const sitU = easeOutCubic((elapsed - T_SITUP_START) / 0.50);
        const localX = lerp(-23.5, -24.5, sitU);
        const chirpPulse = elapsed >= T_CHIRP_START ? getMaleCallBeak(elapsed - T_CHIRP_START) : 0;
        male = {
          x: w * 0.5 + localX * birdScale,
          y: perchedYAt(localX, birdScale) - sitU * 2.5 - chirpPulse * 2.4,
          facing: 1,
          tilt: lerp(0.11, -0.06, sitU),
          mode: 'chirping',
          chirpOpen: chirpPulse,
          headTiltUp: sitU * 0.7 + chirpPulse * 0.45,
          wingPhase: elapsed * 5
        };
      } else {
        // Proud Dad sitting happily in the center with Mom & all 10 babies!
        const localX = -24.5;
        const happyChirpCycle = (elapsed - T_CHIRP_END) % 5.5;
        const happyChirp = happyChirpCycle < 0.7 ? Math.max(0, Math.sin(happyChirpCycle * 14)) * 0.7 : 0;
        male = {
          x: w * 0.5 + localX * birdScale,
          y: perchedYAt(localX, birdScale) + Math.sin(elapsed * 2.4) * 1.0,
          facing: 1,
          tilt: 0.02,
          mode: happyChirp > 0.1 ? 'chirping' : 'perched',
          chirpOpen: happyChirp,
          headTiltUp: happyChirp * 0.4,
          wingPhase: elapsed * 3
        };
      }

      // 3. Compute Female Tan Cardinal state
      let female = null;
      if (elapsed >= T_FEMALE_START) {
        if (elapsed < T_FEMALE_LAND) {
          const u = easeOutCubic((elapsed - T_FEMALE_START) / (T_FEMALE_LAND - T_FEMALE_START));
          const targetLocalX = 34;
          const p = cubicBezier(
            { x: w * 1.09, y: h * 0.28 },
            { x: w * 0.92, y: h * 0.46 },
            { x: w * 0.72, y: h * 0.56 },
            { x: w * 0.5 + targetLocalX * birdScale, y: perchedYAt(targetLocalX, birdScale) },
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
        } else if (elapsed < T_SITUP_START) {
          // Warm wing-wrapped hug with Male!
          const hugP = easeInOutCubic((elapsed - T_FEMALE_LAND) / (T_HUG_DONE - T_FEMALE_LAND));
          const cuddleSway = hugP > 0.9 ? Math.sin((elapsed - T_HUG_DONE) * 2.2) * 0.04 : 0;
          const blinkCycle = (elapsed - T_HUG_DONE) % 3.4;
          const happyBlink = hugP > 0.82 && blinkCycle > 0.3 && blinkCycle < 1.9;
          const localX = lerp(34, 23.5, hugP);
          female = {
            x: w * 0.5 + localX * birdScale,
            y: perchedYAt(localX, birdScale) - Math.sin(hugP * Math.PI) * 4,
            facing: -1,
            tilt: -hugP * 0.11 + cuddleSway,
            mode: 'hugging',
            hugProgress: hugP,
            happyBlink,
            wingPhase: elapsed * 2
          };
        } else if (elapsed < T_CHIRP_END) {
          // Sit up tall & chirp joyfully to call the 10 baby cardinals!
          const sitU = easeOutCubic((elapsed - T_SITUP_START) / 0.55);
          const localX = lerp(23.5, 24.5, sitU);
          const isChirping = elapsed >= T_CHIRP_START;
          const chirpPulse = isChirping ? Math.pow(Math.max(0, Math.sin((elapsed - T_CHIRP_START) * 11 + 1.1)), 1.4) : 0;
          female = {
            x: w * 0.5 + localX * birdScale,
            y: perchedYAt(localX, birdScale) - sitU * 2.5 - chirpPulse * 2.0,
            facing: -1,
            tilt: lerp(-0.11, 0.05, sitU),
            mode: 'chirping',
            chirpOpen: chirpPulse,
            headTiltUp: sitU * 0.7 + chirpPulse * 0.3,
            wingPhase: elapsed * 5
          };
        } else {
          // Proud Mom sitting happily beside Dad & all 10 babies!
          const localX = 24.5;
          const happyChirpCycle = (elapsed - T_CHIRP_END + 2.4) % 5.5;
          const happyChirp = happyChirpCycle < 0.7 ? Math.max(0, Math.sin(happyChirpCycle * 14)) * 0.7 : 0;
          female = {
            x: w * 0.5 + localX * birdScale,
            y: perchedYAt(localX, birdScale) + Math.sin(elapsed * 2.4 + 0.9) * 1.0,
            facing: -1,
            tilt: -0.02,
            mode: happyChirp > 0.1 ? 'chirping' : 'perched',
            chirpOpen: happyChirp,
            headTiltUp: happyChirp * 0.4,
            wingPhase: elapsed * 3
          };
        }
      }

      // 4. Compute the 10 Baby Cardinals flying in & perching beside Mom & Dad!
      const activeBabies = [];
      if (elapsed >= T_BABIES_START) {
        for (const b of this.babies) {
          const bStart = T_BABIES_START + b.startOffset;
          if (elapsed < bStart) continue;

          const bTime = elapsed - bStart;
          const targetX = w * 0.5 + b.offsetX * birdScale;
          const targetY = perchedYAt(b.offsetX, babyScale);
          const faceInward = b.side === -1 ? 1 : -1;

          if (bTime < b.flightDur) {
            const u = easeOutCubic(bTime / b.flightDur);
            const entryX = b.side === -1 ? -0.07 * w : 1.07 * w;
            const ctrl1X = b.side === -1 ? 0.14 * w : 0.86 * w;
            const ctrl2X = lerp(entryX, targetX, 0.78);
            const ctrl2Y = h * (0.48 + (b.slotIdx % 2) * 0.1);
            const p = cubicBezier(
              { x: entryX, y: h * b.entryY },
              { x: ctrl1X, y: h * (b.entryY + 0.12) },
              { x: ctrl2X, y: ctrl2Y },
              { x: targetX, y: targetY },
              u
            );
            activeBabies.push({
              x: p.x,
              y: p.y + Math.sin(elapsed * 18 + b.bobPhase) * 2.2,
              facing: p.dx >= 0 ? 1 : -1,
              tilt: clamp(p.dy * 0.0004, -0.25, 0.25),
              mode: 'flying',
              wingPhase: elapsed * 24 + b.bobPhase,
              babySex: b.side === -1 ? 'baby-red' : 'baby-tan'
            });
            if (Math.random() < dt * 7) {
              this.spawnSparkle(p.x, p.y, b.side === 1, false);
            }
          } else {
            // Adorable landing bounce & happy perched bob/chirp right next to Mom & Dad!
            const landedFor = bTime - b.flightDur;
            const landBounce = landedFor < 0.35 ? -Math.sin((landedFor / 0.35) * Math.PI) * 5.5 : 0;
            const chirpCycle = (elapsed + b.chirpPhase) % 4.6;
            const babyChirp = chirpCycle < 0.55 ? Math.max(0, Math.sin(chirpCycle * 18)) * 0.85 : 0;
            activeBabies.push({
              x: targetX,
              y: targetY + landBounce + Math.sin(elapsed * 3.1 + b.bobPhase) * 0.9,
              facing: faceInward,
              tilt: 0,
              mode: babyChirp > 0.15 ? 'chirping' : 'perched',
              chirpOpen: babyChirp,
              headTiltUp: babyChirp * 0.5,
              wingPhase: elapsed * 4 + b.bobPhase,
              babySex: b.side === -1 ? 'baby-red' : 'baby-tan'
            });
          }
        }
      }

      // 5. Emit sparkles, hug hearts, and parent calling chirp notes!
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

      // Floating hearts during hug AND gently once the full family is gathered
      const inHug = elapsed >= T_FEMALE_LAND + 0.5 && elapsed < T_SITUP_START;
      const familyGathered = elapsed >= T_BABIES_START + 3.2;
      if ((inHug || familyGathered) && elapsed >= this.nextHeartAt) {
        this.spawnHeart(w * 0.5, perchedYAt(0, birdScale) - 24 * birdScale);
        this.nextHeartAt = elapsed + (inHug ? 0.75 : 1.9) + Math.random() * 0.7;
      }

      // Musical chirp notes rising from BOTH parents while calling their babies!
      if (elapsed >= T_CHIRP_START && elapsed <= T_CHIRP_END && elapsed >= this.nextChirpNoteAt) {
        if (male) {
          this.spawnChirpNote(male.x + 18 * birdScale, male.y - 18 * birdScale, -0.8);
        }
        if (female) {
          this.spawnChirpNote(female.x - 18 * birdScale, female.y - 18 * birdScale, 0.8);
        }
        this.nextChirpNoteAt = elapsed + 0.42;
      }

      // 6. Render sparkles, babies, parents, hearts & chirp notes
      this.drawSparkles(ctx, dt);

      // Draw perched babies behind/beside parents cleanly, flying babies on top
      for (const b of activeBabies) {
        if (b.mode !== 'flying') {
          this.drawCardinal(ctx, { ...b, scale: babyScale, sex: b.babySex });
        }
      }

      if (male) {
        this.drawCardinal(ctx, { ...male, scale: birdScale, sex: 'male' });
      }
      if (female) {
        this.drawCardinal(ctx, { ...female, scale: birdScale, sex: 'female' });
      }

      for (const b of activeBabies) {
        if (b.mode === 'flying') {
          this.drawCardinal(ctx, { ...b, scale: babyScale, sex: b.babySex });
        }
      }

      this.drawHearts(ctx, dt);
      this.drawChirpNotes(ctx, dt);

      this.rafId = window.requestAnimationFrame((ts) => this.loop(ts));
    }
  }

  window.CardinalCardScene = CardinalCardScene;
})();
