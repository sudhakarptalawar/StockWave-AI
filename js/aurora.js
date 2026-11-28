// ============================================================
//  SHOCKWAVE AI — Aurora Background  v2  (aurora.js)
//  Much slower, smoother, dreamier waves
// ============================================================

class AuroraBackground {
  constructor(canvasId) {
    this.canvas    = document.getElementById(canvasId);
    if (!this.canvas) return;
    this.ctx       = this.canvas.getContext('2d');
    this.frame     = 0;
    this.particles = [];
    this.mouse     = { x: -9999, y: -9999 };
    this.resize();
    this.initParticles();
    this.bind();
    this.loop();
  }

  resize() {
    this.w = this.canvas.width  = window.innerWidth;
    this.h = this.canvas.height = window.innerHeight;
  }

  initParticles() {
    this.particles = [];
    const count = Math.min(Math.floor((this.w * this.h) / 12000), 120);
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x:    Math.random() * this.w,
        y:    Math.random() * this.h,
        r:    Math.random() * 1.2 + 0.2,
        vx:   (Math.random() - 0.5) * 0.06,  // slower drift
        vy:   (Math.random() - 0.5) * 0.06,
        hue:  Math.random() * 70 + 250,       // blue-purple-teal
        alpha:Math.random() * 0.5 + 0.2,
        phase:Math.random() * Math.PI * 2,
      });
    }
  }

  bind() {
    window.addEventListener('resize', () => { this.resize(); this.initParticles(); });
    window.addEventListener('mousemove', e => { this.mouse.x = e.clientX; this.mouse.y = e.clientY; });
  }

  drawAurora() {
    const { ctx, w, h, frame } = this;
    const t = frame * 0.0004; // very slow time progression

    const bands = [
      { baseY:0.04, amp:70, freq:0.0018, spd:0.9, c1:'rgba(80,20,160,0)',   c2:'rgba(80,20,160,0.14)', c3:'rgba(0,180,160,0.07)' },
      { baseY:0.10, amp:55, freq:0.0022, spd:1.1, c1:'rgba(0,180,160,0)',   c2:'rgba(0,180,160,0.10)', c3:'rgba(100,20,200,0.05)' },
      { baseY:0.17, amp:45, freq:0.0028, spd:0.7, c1:'rgba(60,0,180,0)',    c2:'rgba(60,0,180,0.08)',  c3:'rgba(0,160,140,0.04)' },
      { baseY:0.24, amp:35, freq:0.0033, spd:1.3, c1:'rgba(0,120,120,0)',   c2:'rgba(0,120,120,0.06)', c3:'rgba(80,20,160,0.03)' },
    ];

    bands.forEach(band => {
      const baseY = h * band.baseY;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, baseY);

      for (let x = 0; x <= w; x += 3) {
        const wave =
          Math.sin(x * band.freq + t * band.spd)             * band.amp +
          Math.sin(x * band.freq * 1.6 + t * band.spd * 0.7) * band.amp * 0.35 +
          Math.sin(x * band.freq * 0.5 + t * band.spd * 1.3) * band.amp * 0.2;
        ctx.lineTo(x, baseY + wave);
      }

      ctx.lineTo(w, 0); ctx.lineTo(0, 0); ctx.closePath();

      const grad = ctx.createLinearGradient(0, 0, 0, baseY + band.amp);
      grad.addColorStop(0, band.c2);
      grad.addColorStop(0.55, band.c3);
      grad.addColorStop(1, band.c1);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.restore();
    });
  }

  drawParticles() {
    const { ctx, particles, mouse } = this;
    particles.forEach(p => {
      // gentle mouse repulsion (soft)
      const dx   = p.x - mouse.x;
      const dy   = p.y - mouse.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 90 && dist > 0) {
        const force = (90 - dist) / 90 * 0.25;
        p.vx += (dx / dist) * force;
        p.vy += (dy / dist) * force;
      }

      p.vx *= 0.99; p.vy *= 0.99;
      p.x  += p.vx; p.y  += p.vy;
      p.phase += 0.008; // slower pulse

      if (p.x < 0) p.x = this.w; if (p.x > this.w) p.x = 0;
      if (p.y < 0) p.y = this.h; if (p.y > this.h) p.y = 0;

      const a = p.alpha * (0.6 + 0.4 * Math.sin(p.phase));
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `hsla(${p.hue},70%,70%,${a})`;
      ctx.fill();
    });
  }

  drawConnections() {
    const { ctx, particles, mouse } = this;
    particles.forEach(p => {
      const dx   = p.x - mouse.x;
      const dy   = p.y - mouse.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 120) {
        ctx.beginPath();
        ctx.moveTo(mouse.x, mouse.y);
        ctx.lineTo(p.x, p.y);
        ctx.strokeStyle = `rgba(0,200,170,${0.12 * (1 - dist / 120)})`;
        ctx.lineWidth   = 0.5;
        ctx.stroke();
      }
    });
  }

  drawVignette() {
    const { ctx, w, h } = this;
    const g = ctx.createRadialGradient(w/2, h/2, h * 0.25, w/2, h/2, h * 0.9);
    g.addColorStop(0, 'rgba(5,8,21,0)');
    g.addColorStop(1, 'rgba(5,8,21,0.65)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  }

  loop() {
    this.frame++;
    const ctx = this.ctx;
    ctx.fillStyle = '#050815';
    ctx.fillRect(0, 0, this.w, this.h);
    this.drawAurora();
    this.drawParticles();
    this.drawConnections();
    this.drawVignette();
    requestAnimationFrame(() => this.loop());
  }
}

window.AuroraBackground = AuroraBackground;
