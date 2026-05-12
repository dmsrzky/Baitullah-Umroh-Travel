/* ============================================================
   UMROH PREMIUM — GLOBAL JAVASCRIPT
   script.js v1.0
   ============================================================ */

'use strict';

/* ── Utility Helpers ──────────────────────────────────────── */
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];
const on = (el, event, fn, opts) => el?.addEventListener(event, fn, opts);

/* ── DOM Ready ────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
    initNavbar();
    initMobileMenu();
    initScrollReveal();
    initFAQ();
    initStickyWA();
    initActiveNav();
    initCountUp();
    initFilterPills();
    initBookingForm();
    initSmoothScroll();
    initSeatCountdown();
    initNotifBar();
});

/* ══════════════════════════════════════════════════════════
   NAVBAR — scroll state + transparency
   ══════════════════════════════════════════════════════════ */
function initNavbar() {
    const navbar = $('.navbar');
    const notifBar = $('.notif-bar');
    if (!navbar) return;

    let lastScroll = 0;
    let ticking = false;
    let notifH = 0;
    let navH = 0;

    // ── Measure notif bar height and offset navbar + hero ──
    function applyNotifOffset() {
        notifH = (notifBar && notifBar.offsetHeight > 0) ? notifBar.offsetHeight : 0;
        navH = navbar.offsetHeight;

        // Push navbar below notif bar
        navbar.style.top = notifH + 'px';

        // Expose CSS vars
        document.documentElement.style.setProperty('--notif-h', notifH + 'px');
        document.documentElement.style.setProperty('--nav-h', navH + 'px');
        document.documentElement.style.setProperty('--header-h', (notifH + navH) + 'px');

        // Drive hero padding-top
        // On mobile, let CSS handle it — JS only applies on desktop
        const hero = $('.hero');
        if (hero) {
            const isMobile = window.innerWidth <= 768;
            if (!isMobile) {
                hero.style.paddingTop = (notifH + navH) + 'px';
            } else {
                // On mobile: only account for notif bar height, CSS handles navbar offset
                hero.style.paddingTop = '';
            }
        }
    }

    applyNotifOffset();
    on(window, 'resize', applyNotifOffset, { passive: true });

    if (notifBar) {
        const obs = new MutationObserver(applyNotifOffset);
        obs.observe(notifBar, { attributes: true, attributeFilter: ['style'] });
        const dismissBtn = notifBar.querySelector('.notif-dismiss');
        if (dismissBtn) {
            on(dismissBtn, 'click', () => setTimeout(applyNotifOffset, 380));
        }
    }

    // ── Scroll state — no translateY, only background + top changes ──
    const updateNavbar = () => {
        const scrollY = window.scrollY;

        // Scrolled glass effect
        if (scrollY > 40) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }

        // When notif bar scrolls out of view, pin navbar to top:0
        // When scrolled back up, restore the notif offset
        if (scrollY >= notifH) {
            navbar.style.top = '0px';
        } else {
            navbar.style.top = (notifH - scrollY) + 'px';
        }

        lastScroll = scrollY;
        ticking = false;
    };

    on(window, 'scroll', () => {
        if (!ticking) {
            requestAnimationFrame(updateNavbar);
            ticking = true;
        }
    }, { passive: true });

    updateNavbar();
}

/* ══════════════════════════════════════════════════════════
   MOBILE MENU
   ══════════════════════════════════════════════════════════ */
function initMobileMenu() {
    const hamburger = $('.hamburger');
    const mobileMenu = $('.mobile-menu');
    const mobileLinks = $$('.mobile-nav-link');

    if (!hamburger || !mobileMenu) return;

    const toggleMenu = (open) => {
        hamburger.classList.toggle('open', open);
        mobileMenu.classList.toggle('open', open);
        document.body.style.overflow = open ? 'hidden' : '';
        hamburger.setAttribute('aria-expanded', open);
    };

    on(hamburger, 'click', () => {
        const isOpen = mobileMenu.classList.contains('open');
        toggleMenu(!isOpen);
    });

    // Close on link click
    mobileLinks.forEach(link => {
        on(link, 'click', () => toggleMenu(false));
    });

    // Close on overlay tap (outside menu content)
    on(mobileMenu, 'click', (e) => {
        if (e.target === mobileMenu) toggleMenu(false);
    });

    // Close on Escape
    on(document, 'keydown', (e) => {
        if (e.key === 'Escape') toggleMenu(false);
    });
}

/* ══════════════════════════════════════════════════════════
   ACTIVE NAV LINK
   ══════════════════════════════════════════════════════════ */
function initActiveNav() {
    const currentPath = window.location.pathname.split('/').pop() || 'index.html';
    $$('.nav-link, .mobile-nav-link').forEach(link => {
        const href = link.getAttribute('href');
        if (!href) return;
        const linkPath = href.split('/').pop();
        if (linkPath === currentPath || (currentPath === '' && linkPath === 'index.html')) {
            link.classList.add('active');
        }
    });
}

/* ══════════════════════════════════════════════════════════
   SCROLL REVEAL (Intersection Observer)
   ══════════════════════════════════════════════════════════ */
function initScrollReveal() {
    const elements = $$('[data-reveal]');
    if (!elements.length) return;

    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('revealed');
                    observer.unobserve(entry.target);
                }
            });
        },
        {
            rootMargin: '0px 0px 0px 0px', // trigger as soon as 1px is visible
            threshold: 0,
        }
    );

    elements.forEach(el => observer.observe(el));

    // Also immediately reveal anything already in viewport on load
    requestAnimationFrame(() => {
        elements.forEach(el => {
            const rect = el.getBoundingClientRect();
            if (rect.top < window.innerHeight && rect.bottom > 0) {
                el.classList.add('revealed');
                observer.unobserve(el);
            }
        });
    });
}

/* ══════════════════════════════════════════════════════════
   FAQ ACCORDION
   ══════════════════════════════════════════════════════════ */
function initFAQ() {
    const faqItems = $$('.faq-item');
    if (!faqItems.length) return;

    // Make sure all answers start closed
    faqItems.forEach(item => {
        const answer = $('.faq-answer', item);
        if (answer) answer.style.maxHeight = '0px';
    });

    faqItems.forEach(item => {
        const question = $('.faq-question', item);
        const answer = $('.faq-answer', item);
        const inner = $('.faq-answer-inner', item);
        if (!question || !answer) return;

        on(question, 'click', () => {
            const isOpen = item.classList.contains('open');

            // Close all others
            faqItems.forEach(other => {
                if (other !== item) {
                    other.classList.remove('open');
                    const otherAnswer = $('.faq-answer', other);
                    const otherQ = $('.faq-question', other);
                    if (otherAnswer) otherAnswer.style.maxHeight = '0px';
                    if (otherQ) otherQ.setAttribute('aria-expanded', 'false');
                }
            });

            // Toggle current
            if (isOpen) {
                item.classList.remove('open');
                answer.style.maxHeight = '0px';
                question.setAttribute('aria-expanded', 'false');
            } else {
                item.classList.add('open');
                // Measure actual content height for smooth animation
                const contentH = inner ? inner.scrollHeight : 300;
                answer.style.maxHeight = (contentH + 32) + 'px'; // +32 for padding-bottom
                question.setAttribute('aria-expanded', 'true');
            }
        });

        // Keyboard support
        on(question, 'keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                question.click();
            }
        });
    });
}

/* ══════════════════════════════════════════════════════════
   STICKY WHATSAPP BUTTON
   ══════════════════════════════════════════════════════════ */
function initStickyWA() {
    const waBtn = $('.sticky-wa-btn');
    if (!waBtn) return;

    // Build WhatsApp URL from data attribute or default
    const phone = waBtn.dataset.phone || '6281234567890';
    const message = encodeURIComponent(
        waBtn.dataset.message || 'Assalamu\'alaikum, saya tertarik untuk mengetahui lebih lanjut tentang paket umroh Anda.'
    );

    on(waBtn, 'click', () => {
        window.open(`https://wa.me/${phone}?text=${message}`, '_blank', 'noopener,noreferrer');
    });

    // Show/hide based on scroll
    const toggleVisibility = () => {
        const stickyWA = $('.sticky-wa');
        if (!stickyWA) return;
        if (window.scrollY > 400) {
            stickyWA.style.opacity = '1';
            stickyWA.style.pointerEvents = 'auto';
        } else {
            stickyWA.style.opacity = '0';
            stickyWA.style.pointerEvents = 'none';
        }
    };

    // Initial state
    const stickyWA = $('.sticky-wa');
    if (stickyWA) {
        stickyWA.style.transition = 'opacity 0.3s ease';
        stickyWA.style.opacity = '0';
        stickyWA.style.pointerEvents = 'none';
    }

    on(window, 'scroll', toggleVisibility, { passive: true });
}

/* ══════════════════════════════════════════════════════════
   COUNT UP ANIMATION (stats)
   ══════════════════════════════════════════════════════════ */
function initCountUp() {
    const counters = $$('[data-count]');
    if (!counters.length) return;

    const easeOut = (t) => 1 - Math.pow(1 - t, 3);

    const animateCounter = (el) => {
        const target = parseFloat(el.dataset.count);
        const suffix = el.dataset.suffix || '';
        const prefix = el.dataset.prefix || '';
        const duration = parseInt(el.dataset.duration) || 1800;
        const decimals = el.dataset.decimals ? parseInt(el.dataset.decimals) : 0;
        const startTime = performance.now();

        const update = (currentTime) => {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const eased = easeOut(progress);
            const value = target * eased;
            el.textContent = prefix + value.toFixed(decimals) + suffix;
            if (progress < 1) requestAnimationFrame(update);
        };

        requestAnimationFrame(update);
    };

    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    animateCounter(entry.target);
                    observer.unobserve(entry.target);
                }
            });
        },
        { threshold: 0.5 }
    );

    counters.forEach(el => observer.observe(el));
}

/* ══════════════════════════════════════════════════════════
   FILTER PILLS (Packages page)
   ══════════════════════════════════════════════════════════ */
function initFilterPills() {
    const pills = $$('.filter-pill');
    const cards = $$('.pkg-card[data-category]');
    if (!pills.length || !cards.length) return;

    pills.forEach(pill => {
        on(pill, 'click', () => {
            // Update active pill
            pills.forEach(p => p.classList.remove('active'));
            pill.classList.add('active');

            const filter = pill.dataset.filter;

            cards.forEach(card => {
                const show = filter === 'all' || card.dataset.category === filter;

                if (show) {
                    card.style.display = '';
                    requestAnimationFrame(() => {
                        card.style.opacity = '1';
                        card.style.transform = 'translateY(0)';
                    });
                } else {
                    card.style.opacity = '0';
                    card.style.transform = 'translateY(16px)';
                    setTimeout(() => {
                        card.style.display = 'none';
                    }, 280);
                }
            });
        });
    });
}

/* ══════════════════════════════════════════════════════════
   BOOKING FORM — validation + success modal + WA redirect
   ══════════════════════════════════════════════════════════ */
function initBookingForm() {
    const form = $('#bookingForm');
    if (!form) return;

    const modal = $('#successModal');

    // Live validation
    $$('.form-input, .form-select, .form-textarea', form).forEach(field => {
        on(field, 'blur', () => validateField(field));
        on(field, 'input', () => {
            if (field.classList.contains('error')) validateField(field);
        });
    });

    on(form, 'submit', (e) => {
        e.preventDefault();
        if (validateForm(form)) {
            handleBookingSubmit(form, modal);
        }
    });

    // Modal close
    const modalClose = $('#modalClose');
    const modalWA = $('#modalWhatsApp');

    on(modalClose, 'click', () => closeModal(modal));
    on(modal, 'click', (e) => {
        if (e.target === modal) closeModal(modal);
    });

    on(modalWA, 'click', () => {
        const data = getFormData(form);
        const message = buildWAMessage(data);
        window.open(`https://wa.me/6281234567890?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
    });

    // Dynamic package summary
    const pkgSelect = $('#packageSelect', form);
    if (pkgSelect) {
        on(pkgSelect, 'change', () => updatePackageSummary(pkgSelect.value));
    }
}

function validateField(field) {
    const value = field.value.trim();
    const name = field.name;
    let error = '';

    if (field.required && !value) {
        error = 'Kolom ini wajib diisi.';
    } else if (name === 'email' && value) {
        const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRe.test(value)) error = 'Format email tidak valid.';
    } else if (name === 'phone' && value) {
        const phoneRe = /^[0-9+\-\s]{8,15}$/;
        if (!phoneRe.test(value)) error = 'Nomor telepon tidak valid.';
    }

    const parent = field.closest('.form-group');
    if (!parent) return !error;

    field.classList.toggle('error', !!error);
    let errEl = parent.querySelector('.form-error-msg');

    if (error) {
        if (!errEl) {
            errEl = document.createElement('span');
            errEl.className = 'form-error-msg';
            parent.appendChild(errEl);
        }
        errEl.textContent = '⚠ ' + error;
    } else {
        errEl?.remove();
    }

    return !error;
}

function validateForm(form) {
    const fields = $$('[required]', form);
    let valid = true;
    fields.forEach(field => {
        if (!validateField(field)) valid = false;
    });
    if (!valid) {
        const firstError = $('.form-input.error, .form-select.error, .form-textarea.error', form);
        firstError?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    return valid;
}

function getFormData(form) {
    const data = {};
    new FormData(form).forEach((val, key) => { data[key] = val; });
    return data;
}

function buildWAMessage(data) {
    return `Assalamu'alaikum, saya ingin mendaftar paket umroh:

👤 *Nama:* ${data.name || '-'}
📱 *Telepon:* ${data.phone || '-'}
📧 *Email:* ${data.email || '-'}
🏙 *Kota:* ${data.city || '-'}
📦 *Paket:* ${data.package || '-'}
👥 *Jumlah Jamaah:* ${data.pilgrims || '-'}
📅 *Bulan Keberangkatan:* ${data.departure || '-'}
📝 *Catatan:* ${data.notes || '-'}

Mohon informasi lebih lanjut. Terima kasih.`;
}

function handleBookingSubmit(form, modal) {
    const btn = $('[type="submit"]', form);
    const originalText = btn?.innerHTML;

    // Loading state
    if (btn) {
        btn.disabled = true;
        btn.innerHTML = `<span class="spinner"></span> Memproses...`;
    }

    // Simulate API call
    setTimeout(() => {
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = originalText;
        }
        form.reset();
        updatePackageSummary('');
        openModal(modal);
    }, 1500);
}

function openModal(modal) {
    if (!modal) return;
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
    on(document, 'keydown', escapeModal);
}

function closeModal(modal) {
    if (!modal) return;
    modal.classList.remove('open');
    document.body.style.overflow = '';
    document.removeEventListener('keydown', escapeModal);
}

function escapeModal(e) {
    if (e.key === 'Escape') {
        const modal = $('.modal-overlay.open');
        if (modal) closeModal(modal);
    }
}

/* Package summary panel */
const packageData = {
    'umroh-reguler': {
        name: 'Umroh Reguler',
        duration: '9 Hari',
        hotel: 'Hotel Bintang 4',
        airline: 'Garuda Indonesia',
        price: 'IDR 28.000.000',
    },
    'umroh-vip': {
        name: 'Umroh VIP',
        duration: '12 Hari',
        hotel: 'Hotel Bintang 5 (Dekat Masjid)',
        airline: 'Saudi Airlines',
        price: 'IDR 45.000.000',
    },
    'umroh-ramadhan': {
        name: 'Umroh Ramadhan',
        duration: '14 Hari',
        hotel: 'Hotel Bintang 4',
        airline: 'Garuda Indonesia',
        price: 'IDR 52.000.000',
    },
    'umroh-plus-turki': {
        name: 'Umroh Plus Turki',
        duration: '15 Hari',
        hotel: 'Hotel Bintang 4+',
        airline: 'Turkish Airlines',
        price: 'IDR 58.000.000',
    },
    'paket-keluarga': {
        name: 'Paket Keluarga',
        duration: '10 Hari',
        hotel: 'Hotel Bintang 4',
        airline: 'Garuda Indonesia',
        price: 'IDR 26.000.000 / orang',
    },
};

function updatePackageSummary(pkgKey) {
    const summaryPanel = $('#packageSummary');
    if (!summaryPanel) return;

    const pkg = packageData[pkgKey];
    if (!pkg) {
        summaryPanel.innerHTML = `<p class="text-muted" style="font-size:0.87rem; text-align:center; padding: 1.5rem 0;">Pilih paket untuk melihat ringkasan</p>`;
        return;
    }

    summaryPanel.innerHTML = `
    <div style="display:flex; flex-direction:column; gap:0.75rem;">
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <span style="font-weight:700; font-size:1.05rem; color:var(--clr-navy);">${pkg.name}</span>
        <span class="pkg-badge" style="position:static;">Dipilih</span>
      </div>
      <div class="divider"></div>
      ${[
            ['⏱ Durasi', pkg.duration],
            ['🏨 Hotel', pkg.hotel],
            ['✈️ Maskapai', pkg.airline],
        ].map(([label, value]) => `
        <div style="display:flex; justify-content:space-between; font-size:0.87rem;">
          <span style="color:var(--clr-text-muted);">${label}</span>
          <span style="color:var(--clr-navy); font-weight:500;">${value}</span>
        </div>
      `).join('')}
      <div class="divider"></div>
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <span style="font-size:0.8rem; color:var(--clr-text-muted); text-transform:uppercase; letter-spacing:0.06em;">Mulai dari</span>
        <span style="font-family:var(--font-heading); font-size:1.3rem; font-weight:700; color:var(--clr-emerald);">${pkg.price}</span>
      </div>
    </div>
  `;
}

/* ══════════════════════════════════════════════════════════
   SMOOTH SCROLL (anchor links)
   ══════════════════════════════════════════════════════════ */
function initSmoothScroll() {
    $$('a[href^="#"]').forEach(link => {
        on(link, 'click', (e) => {
            const target = $(link.getAttribute('href'));
            if (!target) return;
            e.preventDefault();
            const offset = 80; // navbar height
            const top = target.getBoundingClientRect().top + window.scrollY - offset;
            window.scrollTo({ top, behavior: 'smooth' });
        });
    });
}

/* ══════════════════════════════════════════════════════════
   SEAT COUNTDOWN (limited seats indicator)
   ══════════════════════════════════════════════════════════ */
function initSeatCountdown() {
    const seatEls = $$('[data-seats]');
    seatEls.forEach(el => {
        const base = parseInt(el.dataset.seats) || 8;
        // Randomize slightly for realism
        const remaining = base - Math.floor(Math.random() * 3);
        el.textContent = `${remaining} kursi tersisa`;
    });
}

/* ══════════════════════════════════════════════════════════
   NOTIFICATION BAR dismiss
   ══════════════════════════════════════════════════════════ */
function initNotifBar() {
    const notifBar = $('.notif-bar');
    const dismissBtn = $('.notif-dismiss');
    if (!notifBar || !dismissBtn) return;

    on(dismissBtn, 'click', () => {
        notifBar.style.height = notifBar.offsetHeight + 'px';
        requestAnimationFrame(() => {
            notifBar.style.transition = 'height 0.3s ease, opacity 0.3s ease, padding 0.3s ease';
            notifBar.style.height = '0';
            notifBar.style.opacity = '0';
            notifBar.style.paddingBlock = '0';
            notifBar.style.overflow = 'hidden';
        });
    });
}

/* ══════════════════════════════════════════════════════════
   TESTIMONIAL SLIDER (simple carousel)
   ══════════════════════════════════════════════════════════ */
class TestimonialSlider {
    constructor(el) {
        this.el = el;
        this.track = $('.slider-track', el);
        this.slides = $$('.slider-slide', el);
        this.prevBtn = $('.slider-prev', el);
        this.nextBtn = $('.slider-next', el);
        this.dotsWrap = $('.slider-dots', el);

        if (!this.track || !this.slides.length) return;

        this.current = 0;
        this.total = this.slides.length;
        this.autoplayInterval = null;
        this.touchStartX = 0;

        this.init();
    }

    init() {
        this.buildDots();
        this.goTo(0);
        this.bindEvents();
        this.startAutoplay();
    }

    buildDots() {
        if (!this.dotsWrap) return;
        this.dotsWrap.innerHTML = '';
        this.slides.forEach((_, i) => {
            const dot = document.createElement('button');
            dot.className = 'slider-dot';
            dot.setAttribute('aria-label', `Slide ${i + 1}`);
            on(dot, 'click', () => {
                this.goTo(i);
                this.resetAutoplay();
            });
            this.dotsWrap.appendChild(dot);
        });
    }

    goTo(index) {
        this.current = (index + this.total) % this.total;
        this.track.style.transform = `translateX(-${this.current * 100}%)`;

        $$('.slider-dot', this.dotsWrap).forEach((dot, i) => {
            dot.classList.toggle('active', i === this.current);
        });
    }

    bindEvents() {
        on(this.prevBtn, 'click', () => { this.goTo(this.current - 1); this.resetAutoplay(); });
        on(this.nextBtn, 'click', () => { this.goTo(this.current + 1); this.resetAutoplay(); });

        // Touch swipe
        on(this.track, 'touchstart', (e) => { this.touchStartX = e.touches[0].clientX; }, { passive: true });
        on(this.track, 'touchend', (e) => {
            const delta = this.touchStartX - e.changedTouches[0].clientX;
            if (Math.abs(delta) > 50) {
                this.goTo(this.current + (delta > 0 ? 1 : -1));
                this.resetAutoplay();
            }
        });
    }

    startAutoplay() {
        this.autoplayInterval = setInterval(() => this.goTo(this.current + 1), 5000);
        on(this.el, 'mouseenter', () => clearInterval(this.autoplayInterval));
        on(this.el, 'mouseleave', () => this.startAutoplay());
    }

    resetAutoplay() {
        clearInterval(this.autoplayInterval);
        this.startAutoplay();
    }
}

// Init all sliders on page
document.addEventListener('DOMContentLoaded', () => {
    $$('[data-slider]').forEach(el => new TestimonialSlider(el));
});

/* ══════════════════════════════════════════════════════════
   PACKAGE SEARCH / LIVE FILTER
   ══════════════════════════════════════════════════════════ */
function initPackageSearch() {
    const searchInput = $('#packageSearch');
    const cards = $$('.pkg-card');
    if (!searchInput || !cards.length) return;

    let debounceTimer;
    on(searchInput, 'input', () => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
            const query = searchInput.value.toLowerCase().trim();
            let visible = 0;

            cards.forEach(card => {
                const text = card.textContent.toLowerCase();
                const match = !query || text.includes(query);
                card.style.display = match ? '' : 'none';
                if (match) visible++;
            });

            // Show/hide no-results message
            let noResults = $('#noResults');
            if (!noResults) {
                noResults = document.createElement('div');
                noResults.id = 'noResults';
                noResults.style.cssText = 'text-align:center; padding:3rem; color:var(--clr-text-muted); grid-column:1/-1;';
                noResults.textContent = 'Paket tidak ditemukan. Coba kata kunci lain.';
                cards[0]?.parentElement?.appendChild(noResults);
            }
            noResults.style.display = visible === 0 ? 'block' : 'none';
        }, 250);
    });
}

document.addEventListener('DOMContentLoaded', initPackageSearch);

/* ══════════════════════════════════════════════════════════
   CONTACT FORM
   ══════════════════════════════════════════════════════════ */
function initContactForm() {
    const form = $('#contactForm');
    if (!form) return;

    on(form, 'submit', (e) => {
        e.preventDefault();
        if (!validateForm(form)) return;

        const btn = $('[type="submit"]', form);
        const original = btn?.innerHTML;
        if (btn) { btn.disabled = true; btn.innerHTML = '<span>Mengirim...</span>'; }

        setTimeout(() => {
            if (btn) { btn.disabled = false; btn.innerHTML = original; }

            // Show inline success
            let msg = $('#contactSuccess');
            if (!msg) {
                msg = document.createElement('div');
                msg.id = 'contactSuccess';
                msg.style.cssText = `
          margin-top: 1rem;
          padding: 1rem 1.25rem;
          background: var(--clr-emerald-pale);
          border: 1px solid var(--clr-emerald);
          border-radius: var(--radius-md);
          color: var(--clr-emerald);
          font-size: 0.9rem;
          font-weight: 600;
        `;
                msg.textContent = '✓ Pesan Anda berhasil dikirim. Tim kami akan segera menghubungi Anda.';
                form.after(msg);
            }
            msg.style.display = 'block';
            form.reset();

            setTimeout(() => { if (msg) msg.style.display = 'none'; }, 6000);
        }, 1400);
    });
}

document.addEventListener('DOMContentLoaded', initContactForm);

/* ══════════════════════════════════════════════════════════
   LAZY LOAD IMAGES
   ══════════════════════════════════════════════════════════ */
function initLazyImages() {
    const images = $$('img[data-src]');
    if (!images.length) return;

    const imgObserver = new IntersectionObserver(
        (entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const img = entry.target;
                    img.src = img.dataset.src;
                    if (img.dataset.srcset) img.srcset = img.dataset.srcset;
                    img.removeAttribute('data-src');
                    imgObserver.unobserve(img);
                }
            });
        },
        { rootMargin: '200px 0px' }
    );

    images.forEach(img => imgObserver.observe(img));
}

document.addEventListener('DOMContentLoaded', initLazyImages);

/* ══════════════════════════════════════════════════════════
   PACKAGE COMPARE TOGGLE
   ══════════════════════════════════════════════════════════ */
function initCompare() {
    const compareSection = $('#compareSection');
    const toggleBtn = $('#compareToggle');
    if (!compareSection || !toggleBtn) return;

    let visible = false;

    on(toggleBtn, 'click', () => {
        visible = !visible;
        compareSection.style.display = visible ? 'block' : 'none';
        toggleBtn.textContent = visible ? 'Sembunyikan Perbandingan' : 'Bandingkan Semua Paket';
        if (visible) {
            compareSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    });
}

document.addEventListener('DOMContentLoaded', initCompare);

/* ══════════════════════════════════════════════════════════
   BOOKING STEPS INDICATOR
   ══════════════════════════════════════════════════════════ */
function initBookingSteps() {
    const steps = $$('.booking-step-indicator');
    if (!steps.length) return;

    const form = $('#bookingForm');
    if (!form) return;

    // Highlight step based on which form section is in view
    const sections = $$('.form-section', form);
    if (!sections.length) return;

    const sectionObserver = new IntersectionObserver(
        (entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const idx = sections.indexOf(entry.target);
                    steps.forEach((s, i) => s.classList.toggle('active', i === idx));
                }
            });
        },
        { threshold: 0.6 }
    );

    sections.forEach(sec => sectionObserver.observe(sec));
}

document.addEventListener('DOMContentLoaded', initBookingSteps);

/* ══════════════════════════════════════════════════════════
   UTILITY — Spinner CSS (injected if needed)
   ══════════════════════════════════════════════════════════ */
(function injectSpinnerStyle() {
    const style = document.createElement('style');
    style.textContent = `
    .spinner {
      display: inline-block;
      width: 14px;
      height: 14px;
      border: 2px solid rgba(255,255,255,0.4);
      border-top-color: #fff;
      border-radius: 50%;
      animation: spin 0.7s linear infinite;
      vertical-align: middle;
    }
    @keyframes spin { to { transform: rotate(360deg); } }

    .slider-track {
      display: flex;
      transition: transform 0.5s cubic-bezier(0.4,0,0.2,1);
    }

    .slider-slide { flex: 0 0 100%; }

    .slider-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--clr-gray-200);
      border: none;
      cursor: pointer;
      transition: all 0.25s;
      padding: 0;
    }

    .slider-dot.active {
      background: var(--clr-emerald);
      width: 24px;
      border-radius: 4px;
    }

    .slider-dots {
      display: flex;
      gap: 0.4rem;
      align-items: center;
      justify-content: center;
      margin-top: 1.5rem;
    }

    .slider-prev,
    .slider-next {
      width: 44px;
      height: 44px;
      border-radius: 50%;
      background: var(--clr-white);
      border: 1.5px solid var(--clr-gray-100);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.1rem;
      color: var(--clr-navy);
      cursor: pointer;
      transition: all 0.2s;
      box-shadow: var(--shadow-sm);
    }

    .slider-prev:hover,
    .slider-next:hover {
      background: var(--clr-emerald);
      color: #fff;
      border-color: var(--clr-emerald);
    }
  `;
    document.head.appendChild(style);
})();