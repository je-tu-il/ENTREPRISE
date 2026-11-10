/* ============================================
   QUANTIQUEPRIME — Main JavaScript
   ============================================ */

// ── Navbar scroll behavior ──
const navbar = document.getElementById('navbar');
let lastScroll = 0;

window.addEventListener('scroll', () => {
    const currentScroll = window.scrollY;
    if (currentScroll > 60) {
        navbar.classList.add('navbar--scrolled');
    } else {
        navbar.classList.remove('navbar--scrolled');
    }
    lastScroll = currentScroll;
}, { passive: true });

// ── Mobile burger menu ──
const burgerBtn = document.getElementById('burgerBtn');
const navLinks = document.getElementById('navLinks');

burgerBtn.addEventListener('click', () => {
    navLinks.classList.toggle('navbar__links--open');
    burgerBtn.classList.toggle('burger--active');
});

navLinks.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => {
        navLinks.classList.remove('navbar__links--open');
        burgerBtn.classList.remove('burger--active');
    });
});

// ── Smooth scroll for anchor links ──
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', (e) => {
        const target = document.querySelector(anchor.getAttribute('href'));
        if (target) {
            e.preventDefault();
            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    });
});

// ── Tab switching (Solutions) ──
const tabConsumer = document.getElementById('tabConsumer');
const tabDeveloper = document.getElementById('tabDeveloper');
const panelConsumer = document.getElementById('panel-consumer');
const panelDeveloper = document.getElementById('panel-developer');
const tabIndicator = document.getElementById('tabIndicator');

function switchTab(tab) {
    if (tab === 'consumer') {
        tabConsumer.classList.add('tabs__btn--active');
        tabDeveloper.classList.remove('tabs__btn--active');
        panelConsumer.classList.add('tabs__panel--active');
        panelDeveloper.classList.remove('tabs__panel--active');
        tabIndicator.classList.remove('tabs__indicator--right');
    } else {
        tabDeveloper.classList.add('tabs__btn--active');
        tabConsumer.classList.remove('tabs__btn--active');
        panelDeveloper.classList.add('tabs__panel--active');
        panelConsumer.classList.remove('tabs__panel--active');
        tabIndicator.classList.add('tabs__indicator--right');
    }
}

tabConsumer.addEventListener('click', () => switchTab('consumer'));
tabDeveloper.addEventListener('click', () => switchTab('developer'));

// ── Pricing toggle ──
const pricingConsumer = document.getElementById('pricingConsumer');
const pricingDeveloper = document.getElementById('pricingDeveloper');
const pricingGridConsumer = document.getElementById('pricing-consumer');
const pricingGridDeveloper = document.getElementById('pricing-developer');

function switchPricing(type) {
    if (type === 'consumer') {
        pricingConsumer.classList.add('pricing__toggle-btn--active');
        pricingDeveloper.classList.remove('pricing__toggle-btn--active');
        pricingGridConsumer.classList.add('pricing__grid--active');
        pricingGridDeveloper.classList.remove('pricing__grid--active');
    } else {
        pricingDeveloper.classList.add('pricing__toggle-btn--active');
        pricingConsumer.classList.remove('pricing__toggle-btn--active');
        pricingGridDeveloper.classList.add('pricing__grid--active');
        pricingGridConsumer.classList.remove('pricing__grid--active');
    }
}

pricingConsumer.addEventListener('click', () => switchPricing('consumer'));
pricingDeveloper.addEventListener('click', () => switchPricing('developer'));

// ── Animated counter (Proof numbers) ──
function animateCounter(element, target, duration = 2000) {
    const start = 0;
    const startTime = performance.now();

    function update(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3); // cubic ease-out
        const current = Math.round(start + (target - start) * eased);

        if (target >= 1000) {
            element.textContent = current.toLocaleString('fr-FR') + '+';
        } else {
            element.textContent = current + '+';
        }

        if (progress < 1) {
            requestAnimationFrame(update);
        }
    }

    requestAnimationFrame(update);
}

// ── Intersection Observer for scroll reveals ──
const revealElements = document.querySelectorAll(
    '.threat__card, .timeline__item, .step, .pricing-card, .feature, .threat__shield'
);

revealElements.forEach(el => el.classList.add('reveal'));

const proofNumbers = document.querySelectorAll('.proof__number');
let proofAnimated = false;

const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('reveal--visible');

            // Animate proof counters when hero section is visible
            if (!proofAnimated && entry.target.closest('.hero')) {
                proofAnimated = true;
                proofNumbers.forEach(el => {
                    const target = parseInt(el.dataset.target, 10);
                    animateCounter(el, target);
                });
            }

            observer.unobserve(entry.target);
        }
    });
}, {
    threshold: 0.15,
    rootMargin: '0px 0px -50px 0px'
});

revealElements.forEach(el => observer.observe(el));

// Also observe proof section separately
const heroSection = document.getElementById('hero');
if (heroSection) {
    const heroObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting && !proofAnimated) {
                proofAnimated = true;
                proofNumbers.forEach(el => {
                    const target = parseInt(el.dataset.target, 10);
                    animateCounter(el, target);
                });
                heroObserver.unobserve(entry.target);
            }
        });
    }, { threshold: 0.5 });
    heroObserver.observe(heroSection);
}

// ── Particle system for hero ──
function createParticles() {
    const container = document.getElementById('heroParticles');
    if (!container) return;

    const particleCount = 40;

    for (let i = 0; i < particleCount; i++) {
        const particle = document.createElement('div');
        particle.style.cssText = `
      position: absolute;
      width: ${Math.random() * 3 + 1}px;
      height: ${Math.random() * 3 + 1}px;
      background: ${Math.random() > 0.5 ? 'var(--color-accent)' : 'var(--color-purple)'};
      border-radius: 50%;
      top: ${Math.random() * 100}%;
      left: ${Math.random() * 100}%;
      opacity: ${Math.random() * 0.5 + 0.1};
      animation: particleFloat ${Math.random() * 8 + 6}s ease-in-out infinite;
      animation-delay: ${Math.random() * -10}s;
    `;
        container.appendChild(particle);
    }

    // Add CSS animation
    if (!document.getElementById('particleStyles')) {
        const style = document.createElement('style');
        style.id = 'particleStyles';
        style.textContent = `
      @keyframes particleFloat {
        0%, 100% { transform: translate(0, 0) scale(1); opacity: 0.2; }
        25% { transform: translate(${Math.random() * 40 - 20}px, -30px) scale(1.2); opacity: 0.5; }
        50% { transform: translate(${Math.random() * 60 - 30}px, -15px) scale(0.8); opacity: 0.3; }
        75% { transform: translate(${Math.random() * 40 - 20}px, -40px) scale(1.1); opacity: 0.4; }
      }
    `;
        document.head.appendChild(style);
    }
}

createParticles();

// ── Stagger animation for timeline items ──
const timelineItems = document.querySelectorAll('.timeline__item');
timelineItems.forEach((item, index) => {
    item.style.transitionDelay = `${index * 150}ms`;
});

// ── Pricing card hover tilt effect ──
document.querySelectorAll('.pricing-card').forEach(card => {
    card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const centerX = rect.width / 2;
        const centerY = rect.height / 2;
        const rotateX = (y - centerY) / 25;
        const rotateY = (centerX - x) / 25;

        card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) ${card.classList.contains('pricing-card--featured') ? 'scale(1.03)' : ''}`;
    });

    card.addEventListener('mouseleave', () => {
        card.style.transform = card.classList.contains('pricing-card--featured') ? 'scale(1.03)' : '';
    });
});

// ── Code typing effect for developer tab ──
let codeTyped = false;
const devTabObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting && !codeTyped) {
            codeTyped = true;
            const codeBlock = document.getElementById('codeDemo');
            if (codeBlock) {
                codeBlock.style.opacity = '0';
                setTimeout(() => {
                    codeBlock.style.transition = 'opacity 0.6s ease';
                    codeBlock.style.opacity = '1';
                }, 300);
            }
        }
    });
}, { threshold: 0.3 });

const devPanel = document.getElementById('panel-developer');
if (devPanel) devTabObserver.observe(devPanel);

// ── Active nav link highlight on scroll ──
const sections = document.querySelectorAll('section[id]');
const navLinksAll = document.querySelectorAll('.nav-link[href^="#"]');

window.addEventListener('scroll', () => {
    let current = '';
    sections.forEach(section => {
        const sectionTop = section.offsetTop - 100;
        if (window.scrollY >= sectionTop) {
            current = section.getAttribute('id');
        }
    });

    navLinksAll.forEach(link => {
        link.classList.remove('nav-link--active');
        if (link.getAttribute('href') === `#${current}`) {
            link.classList.add('nav-link--active');
        }
    });
}, { passive: true });
