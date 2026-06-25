/* ============================================================
   NEURABOT — CYBORG THEME
   Main JavaScript — Interactions, Animations, Functionality
   ============================================================ */

'use strict';

// ── Utility ─────────────────────────────────────────────────
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ============================================================
//  SCROLL PROGRESS BAR
// ============================================================
function initScrollProgress() {
  const bar = $('#scroll-progress');
  if (!bar) return;

  window.addEventListener('scroll', () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const pct = (window.scrollY / max) * 100;
    bar.style.width = `${Math.min(pct, 100)}%`;
  }, { passive: true });
}

// ============================================================
//  NAVBAR — SCROLL & MOBILE
// ============================================================
function initNavbar() {
  const nav  = $('#navbar');
  const ham  = $('#nav-hamburger');
  const mNav = $('#mobile-nav');
  if (!nav) return;

  // Scroll state
  window.addEventListener('scroll', () => {
    nav.classList.toggle('scrolled', window.scrollY > 40);
  }, { passive: true });

  // Hamburger toggle
  if (ham && mNav) {
    ham.addEventListener('click', () => {
      ham.classList.toggle('active');
      mNav.classList.toggle('open');
      document.body.style.overflow = mNav.classList.contains('open') ? 'hidden' : '';
    });

    // Close on link click
    $$('a', mNav).forEach(a => {
      a.addEventListener('click', () => {
        ham.classList.remove('active');
        mNav.classList.remove('open');
        document.body.style.overflow = '';
      });
    });
  }
}

// ============================================================
//  PARTICLE CANVAS (Hero Background)
// ============================================================
function initParticleCanvas() {
  if (prefersReducedMotion) return;

  const canvas = $('#hero-canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  let particles = [];
  let animId;
  let W, H;

  const COLORS = ['#a855f7', '#e879f9', '#c4b5fd'];
  const COUNT  = Math.min(80, Math.floor(window.innerWidth / 14));

  function resize() {
    W = canvas.width  = canvas.offsetWidth;
    H = canvas.height = canvas.offsetHeight;
  }

  class Particle {
    constructor() { this.reset(true); }
    reset(init = false) {
      this.x  = Math.random() * W;
      this.y  = init ? Math.random() * H : H + 10;
      this.vx = (Math.random() - 0.5) * 0.4;
      this.vy = -(Math.random() * 0.5 + 0.2);
      this.r  = Math.random() * 1.8 + 0.5;
      this.color = COLORS[Math.floor(Math.random() * COLORS.length)];
      this.alpha = Math.random() * 0.6 + 0.2;
      this.life  = 0;
      this.maxLife = Math.random() * 300 + 200;
    }
    update() {
      this.x += this.vx;
      this.y += this.vy;
      this.life++;
      const progress = this.life / this.maxLife;
      this.alpha = Math.sin(progress * Math.PI) * 0.7;
      if (this.life >= this.maxLife || this.y < -10) this.reset();
    }
    draw() {
      ctx.save();
      ctx.globalAlpha = this.alpha;
      ctx.fillStyle = this.color;
      ctx.shadowBlur = 8;
      ctx.shadowColor = this.color;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Connection lines between close particles
  function drawConnections() {
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const dx = particles[i].x - particles[j].x;
        const dy = particles[i].y - particles[j].y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 110) {
          const alpha = (1 - dist / 110) * 0.18;
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.strokeStyle = '#a855f7';
          ctx.lineWidth = 0.5;
          ctx.beginPath();
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.stroke();
          ctx.restore();
        }
      }
    }
  }

  function loop() {
    ctx.clearRect(0, 0, W, H);
    drawConnections();
    particles.forEach(p => { p.update(); p.draw(); });
    animId = requestAnimationFrame(loop);
  }

  resize();
  for (let i = 0; i < COUNT; i++) particles.push(new Particle());

  window.addEventListener('resize', () => {
    cancelAnimationFrame(animId);
    resize();
    loop();
  }, { passive: true });

  loop();
}

// ============================================================
//  SCROLL REVEAL
// ============================================================
function initScrollReveal() {
  const targets = $$('.reveal, .reveal-left, .reveal-right');
  if (!targets.length) return;

  if (prefersReducedMotion) {
    targets.forEach(el => el.classList.add('visible'));
    return;
  }

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -48px 0px' });

  targets.forEach(el => observer.observe(el));
}

// ============================================================
//  COUNTER ANIMATION (stats)
// ============================================================
function initCounterAnimation() {
  if (prefersReducedMotion) return;

  const counters = $$('[data-counter]');
  if (!counters.length) return;

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const el  = entry.target;
      const end = parseInt(el.dataset.counter, 10);
      const suffix = el.dataset.suffix || '';
      const duration = 1800;
      const start = performance.now();

      function step(now) {
        const elapsed  = now - start;
        const progress = Math.min(elapsed / duration, 1);
        const eased    = 1 - Math.pow(1 - progress, 3);
        el.textContent = Math.floor(eased * end) + suffix;
        if (progress < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
      observer.unobserve(el);
    });
  }, { threshold: 0.5 });

  counters.forEach(el => observer.observe(el));
}

// ============================================================
//  SMOOTH SCROLL (for anchor links)
// ============================================================
function initSmoothScroll() {
  $$('a[href^="#"]').forEach(link => {
    link.addEventListener('click', e => {
      const id = link.getAttribute('href');
      if (id === '#') return;
      const target = $(id);
      if (!target) return;
      e.preventDefault();
      const offset = 80;
      const top    = target.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    });
  });
}

// ============================================================
//  FLOATING ORB MOUSE PARALLAX
// ============================================================
function initOrbParallax() {
  if (prefersReducedMotion) return;
  const orbs = $$('.orb-parallax');
  if (!orbs.length) return;

  document.addEventListener('mousemove', e => {
    const cx = window.innerWidth  / 2;
    const cy = window.innerHeight / 2;
    const dx = (e.clientX - cx) / cx;
    const dy = (e.clientY - cy) / cy;

    orbs.forEach((orb, i) => {
      const depth = (i + 1) * 0.015;
      orb.style.transform = `translate(${dx * depth * 60}px, ${dy * depth * 40}px)`;
    });
  });
}

// ============================================================
//  ACTIVE NAV LINK ON SCROLL
// ============================================================
function initActiveNavLink() {
  const sections = $$('section[id]');
  const navLinks = $$('#navbar .nav-links a');
  if (!sections.length || !navLinks.length) return;

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        navLinks.forEach(a => {
          a.style.color = '';
          if (a.getAttribute('href') === `#${entry.target.id}`) {
            a.style.color = 'var(--color-cyan)';
          }
        });
      }
    });
  }, { rootMargin: '-40% 0px -50% 0px' });

  sections.forEach(s => observer.observe(s));
}

// ============================================================
//  BUTTON RIPPLE EFFECT
// ============================================================
function initRipple() {
  if (prefersReducedMotion) return;
  $$('.btn').forEach(btn => {
    btn.addEventListener('click', function(e) {
      const rect   = btn.getBoundingClientRect();
      const ripple = document.createElement('span');
      ripple.style.cssText = `
        position:absolute;
        border-radius:50%;
        background:rgba(255,255,255,0.25);
        width:0; height:0;
        left:${e.clientX - rect.left}px;
        top:${e.clientY - rect.top}px;
        transform:translate(-50%,-50%);
        animation:rippleAnim 0.5s ease-out forwards;
        pointer-events:none;
      `;
      btn.style.position = 'relative';
      btn.style.overflow = 'hidden';
      btn.appendChild(ripple);
      setTimeout(() => ripple.remove(), 600);
    });
  });

  // Inject ripple keyframes
  if (!$('#ripple-keyframes')) {
    const style = document.createElement('style');
    style.id = 'ripple-keyframes';
    style.textContent = `
      @keyframes rippleAnim {
        to { width:200px; height:200px; opacity:0; }
      }
    `;
    document.head.appendChild(style);
  }
}

// ============================================================
//  GLITCH TEXT EFFECT (Hero Title)
// ============================================================
function initGlitchEffect() {
  if (prefersReducedMotion) return;
  const glitch = $('#glitch-text');
  if (!glitch) return;

  const text = glitch.textContent;
  glitch.setAttribute('data-text', text);

  if (!$('#glitch-keyframes')) {
    const style = document.createElement('style');
    style.id = 'glitch-keyframes';
    style.textContent = `
      #glitch-text {
        position: relative;
      }
      #glitch-text::before,
      #glitch-text::after {
        content: attr(data-text);
        position: absolute;
        top: 0; left: 0;
        width: 100%;
        background: inherit;
        -webkit-background-clip: text;
        background-clip: text;
        -webkit-text-fill-color: transparent;
      }
      #glitch-text::before {
        left: 2px;
        text-shadow: none;
        animation: glitchA 4s infinite;
        clip-path: polygon(0 20%, 100% 20%, 100% 40%, 0 40%);
        opacity: 0.7;
      }
      #glitch-text::after {
        left: -2px;
        animation: glitchB 4s infinite;
        clip-path: polygon(0 60%, 100% 60%, 100% 80%, 0 80%);
        opacity: 0.7;
      }
      @keyframes glitchA {
        0%, 90%, 100% { transform: translate(0); opacity: 0; }
        92% { transform: translate(-3px, 1px); opacity: 0.7; }
        94% { transform: translate(2px, -1px); opacity: 0; }
        96% { transform: translate(-2px, 2px); opacity: 0.7; }
      }
      @keyframes glitchB {
        0%, 88%, 100% { transform: translate(0); opacity: 0; }
        90% { transform: translate(3px, -1px); opacity: 0.7; }
        93% { transform: translate(-2px, 1px); opacity: 0; }
        95% { transform: translate(2px, -2px); opacity: 0.7; }
      }
    `;
    document.head.appendChild(style);
  }
}

// ============================================================
//  CONTACT FORM HANDLER
// ============================================================
function initContactForm() {
  const form = $('#contact-form');
  if (!form) return;

  form.addEventListener('submit', function(e) {
    e.preventDefault();

    const name = $('#contact-name').value.trim();
    const email = $('#contact-email').value.trim();
    const message = $('#contact-message').value.trim();

    if (!name || !email || !message) {
      showNotification('Please fill in all fields', 'error');
      return;
    }

    showNotification('Message sent! We\'ll get back to you soon.', 'success');
    form.reset();
  });
}

// ============================================================
//  NOTIFICATION SYSTEM
// ============================================================
function showNotification(message, type = 'success') {
  const existing = $('.notification');
  if (existing) existing.remove();

  const notification = document.createElement('div');
  notification.className = 'notification';
  notification.innerHTML = `
    <span>${message}</span>
    <button class="notification-close">&times;</button>
  `;

  notification.style.cssText = `
    position: fixed;
    bottom: 24px;
    right: 24px;
    padding: 16px 24px;
    background: ${type === 'success' ? 'linear-gradient(135deg, #a855f7, #e879f9)' : '#ef4444'};
    color: white;
    border-radius: 16px;
    display: flex;
    align-items: center;
    gap: 16px;
    z-index: 9999;
    animation: notifSlideIn 0.3s ease;
    box-shadow: 0 10px 40px rgba(168, 85, 247, 0.4);
    font-family: var(--font-heading);
    font-size: 0.95rem;
  `;

  document.body.appendChild(notification);

  if (!$('#notif-keyframes')) {
    const style = document.createElement('style');
    style.id = 'notif-keyframes';
    style.textContent = `
      @keyframes notifSlideIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
      }
      @keyframes notifSlideOut {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(100%); opacity: 0; }
      }
      .notification-close {
        background: none;
        border: none;
        color: white;
        font-size: 1.5rem;
        cursor: pointer;
        padding: 0;
        line-height: 1;
      }
    `;
    document.head.appendChild(style);
  }

  const closeBtn = notification.querySelector('.notification-close');
  closeBtn.addEventListener('click', () => {
    notification.style.animation = 'notifSlideOut 0.3s ease forwards';
    setTimeout(() => notification.remove(), 300);
  });

  setTimeout(() => {
    if (notification.parentElement) {
      notification.style.animation = 'notifSlideOut 0.3s ease forwards';
      setTimeout(() => notification.remove(), 300);
    }
  }, 5000);
}

// ============================================================
//  INIT ALL
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
  initScrollProgress();
  initNavbar();
  initParticleCanvas();
  initScrollReveal();
  initCounterAnimation();
  initSmoothScroll();
  initOrbParallax();
  initActiveNavLink();
  initRipple();
  initGlitchEffect();
  initContactForm();
});
