document.addEventListener("DOMContentLoaded", () => {
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // 1. Preloader
    const preloader = document.getElementById("preloader");
    const hidePreloader = () => {
        if (preloader && !preloader.classList.contains("hidden")) {
            preloader.classList.add("hidden");
        }
    };
    window.addEventListener("load", () => setTimeout(hidePreloader, 450));
    setTimeout(hidePreloader, 1600);

    // 2. Typed.js Multi-Role Typing
    if (typeof Typed !== "undefined" && document.querySelector(".text")) {
        new Typed(".text", {
            strings: [
                "Web Developer",
                "Computing Science Student",
                "VP, TRUSU Data Science Club",
                "Data &amp; TDD Enthusiast"
            ],
            typeSpeed: 65,
            backSpeed: 40,
            backDelay: 1400,
            loop: true
        });
    }

    // 3. Interactive Constellation Particle Background
    const canvas = document.getElementById("bg-canvas");
    if (canvas && !prefersReducedMotion) {
        const ctx = canvas.getContext("2d");
        let width = (canvas.width = window.innerWidth);
        let height = (canvas.height = window.innerHeight);
        const mouse = { x: null, y: null, radius: 130 };

        window.addEventListener("resize", () => {
            width = canvas.width = window.innerWidth;
            height = canvas.height = window.innerHeight;
            initParticles();
        });

        window.addEventListener("mousemove", (e) => {
            mouse.x = e.clientX;
            mouse.y = e.clientY;
        });

        window.addEventListener("mouseout", () => {
            mouse.x = null;
            mouse.y = null;
        });

        let particles = [];
        const initParticles = () => {
            const count = Math.min(85, Math.max(28, Math.floor((width * height) / 18000)));
            particles = Array.from({ length: count }, () => ({
                x: Math.random() * width,
                y: Math.random() * height,
                vx: (Math.random() - 0.5) * 0.55,
                vy: (Math.random() - 0.5) * 0.55,
                size: Math.random() * 2 + 1
            }));
        };

        const animateParticles = () => {
            ctx.clearRect(0, 0, width, height);

            for (let i = 0; i < particles.length; i++) {
                const p = particles[i];
                p.x += p.vx;
                p.y += p.vy;

                if (p.x < 0 || p.x > width) p.vx *= -1;
                if (p.y < 0 || p.y > height) p.vy *= -1;

                if (mouse.x !== null && mouse.y !== null) {
                    const dx = p.x - mouse.x;
                    const dy = p.y - mouse.y;
                    const dist = Math.hypot(dx, dy);
                    if (dist < mouse.radius && dist > 0) {
                        const force = (mouse.radius - dist) / mouse.radius;
                        p.x += (dx / dist) * force * 1.4;
                        p.y += (dy / dist) * force * 1.4;
                    }
                }

                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                ctx.fillStyle = "rgba(0, 238, 255, 0.55)";
                ctx.fill();

                for (let j = i + 1; j < particles.length; j++) {
                    const p2 = particles[j];
                    const dx = p.x - p2.x;
                    const dy = p.y - p2.y;
                    const dist = Math.hypot(dx, dy);
                    if (dist < 125) {
                        ctx.beginPath();
                        ctx.strokeStyle = `rgba(0, 238, 255, ${(1 - dist / 125) * 0.22})`;
                        ctx.lineWidth = 1;
                        ctx.moveTo(p.x, p.y);
                        ctx.lineTo(p2.x, p2.y);
                        ctx.stroke();
                    }
                }
            }
            requestAnimationFrame(animateParticles);
        };

        initParticles();
        animateParticles();
    }

    // 4. Cursor Spotlight Glow & Magnetic Buttons
    const cursorGlow = document.querySelector(".cursor-glow");
    if (cursorGlow && !prefersReducedMotion && window.matchMedia("(pointer: fine)").matches) {
        window.addEventListener("mousemove", (e) => {
            cursorGlow.style.left = `${e.clientX}px`;
            cursorGlow.style.top = `${e.clientY}px`;
        });

        document.querySelectorAll(".magnetic").forEach((btn) => {
            btn.addEventListener("mousemove", (e) => {
                const rect = btn.getBoundingClientRect();
                const x = e.clientX - rect.left - rect.width / 2;
                const y = e.clientY - rect.top - rect.height / 2;
                btn.style.transform = `translate(${x * 0.16}px, ${y * 0.22}px)`;
            });
            btn.addEventListener("mouseleave", () => {
                btn.style.transform = "";
            });
        });
    } else if (cursorGlow) {
        cursorGlow.style.display = "none";
    }

    // 5. 3D Card Tilt Effect
    if (!prefersReducedMotion && window.matchMedia("(pointer: fine)").matches) {
        document.querySelectorAll("[data-tilt]").forEach((card) => {
            card.addEventListener("mousemove", (e) => {
                const rect = card.getBoundingClientRect();
                const x = (e.clientX - rect.left) / rect.width - 0.5;
                const y = (e.clientY - rect.top) / rect.height - 0.5;
                card.style.transform = `perspective(900px) rotateX(${(-y * 8).toFixed(2)}deg) rotateY(${(x * 8).toFixed(2)}deg) translateY(-4px)`;
            });
            card.addEventListener("mouseleave", () => {
                card.style.transform = "";
            });
        });
    }

    // 6. Scroll Progress, Sticky Header, Scroll-Spy & Back-to-Top
    const header = document.getElementById("header");
    const scrollProgress = document.getElementById("scrollProgress");
    const backToTop = document.getElementById("backToTop");
    const navLinks = document.querySelectorAll(".navbar a");
    const sections = document.querySelectorAll("section[id]");

    const onScroll = () => {
        const scrollY = window.scrollY;
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;
        if (scrollProgress && docHeight > 0) {
            scrollProgress.style.width = `${(scrollY / docHeight) * 100}%`;
        }
        if (header) {
            header.classList.toggle("scrolled", scrollY > 40);
        }
        if (backToTop) {
            backToTop.classList.toggle("show", scrollY > 450);
        }

        let currentId = "home";
        sections.forEach((sec) => {
            if (scrollY >= sec.offsetTop - 160) {
                currentId = sec.getAttribute("id");
            }
        });
        navLinks.forEach((link) => {
            link.classList.toggle("active", link.getAttribute("href") === `#${currentId}`);
        });
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    if (backToTop) {
        backToTop.addEventListener("click", () => {
            window.scrollTo({ top: 0, behavior: "smooth" });
        });
    }

    // 7. Mobile Menu Toggle
    const menuToggle = document.getElementById("menuToggle");
    const navbar = document.getElementById("navbar");
    if (menuToggle && navbar) {
        menuToggle.addEventListener("click", () => {
            const isOpen = navbar.classList.toggle("active");
            menuToggle.setAttribute("aria-expanded", String(isOpen));
            menuToggle.innerHTML = isOpen ? "<i class='bx bx-x'></i>" : "<i class='bx bx-menu'></i>";
        });

        navLinks.forEach((link) => {
            link.addEventListener("click", () => {
                navbar.classList.remove("active");
                menuToggle.setAttribute("aria-expanded", "false");
                menuToggle.innerHTML = "<i class='bx bx-menu'></i>";
            });
        });
    }

    // 8. Intersection Observer: Scroll Reveals, Skill Bars & Counters
    const revealEls = document.querySelectorAll(".reveal-up, .reveal-left, .reveal-right");
    const revealObserver = new IntersectionObserver(
        (entries, obs) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add("in-view");
                    obs.unobserve(entry.target);
                }
            });
        },
        { threshold: 0.14 }
    );
    revealEls.forEach((el) => revealObserver.observe(el));

    const barFills = document.querySelectorAll(".bar-fill");
    const barObserver = new IntersectionObserver(
        (entries, obs) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    const targetWidth = entry.target.getAttribute("data-width") || "0%";
                    entry.target.style.width = targetWidth;
                    obs.unobserve(entry.target);
                }
            });
        },
        { threshold: 0.4 }
    );
    barFills.forEach((bar) => barObserver.observe(bar));

    const counters = document.querySelectorAll(".counter");
    const counterObserver = new IntersectionObserver(
        (entries, obs) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                const el = entry.target;
                const target = parseInt(el.getAttribute("data-target"), 10) || 0;
                if (prefersReducedMotion) {
                    el.textContent = target;
                    obs.unobserve(el);
                    return;
                }
                const duration = 1200;
                const startTime = performance.now();
                const tick = (now) => {
                    const progress = Math.min((now - startTime) / duration, 1);
                    const eased = 1 - Math.pow(1 - progress, 3);
                    el.textContent = Math.floor(eased * target);
                    if (progress < 1) {
                        requestAnimationFrame(tick);
                    } else {
                        el.textContent = target;
                    }
                };
                requestAnimationFrame(tick);
                obs.unobserve(el);
            });
        },
        { threshold: 0.5 }
    );
    counters.forEach((counter) => counterObserver.observe(counter));

    // 9. Project Category Filter Tabs
    const filterButtons = document.querySelectorAll(".filter-btn");
    const projectCards = document.querySelectorAll(".portfolio-list .project");
    filterButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
            filterButtons.forEach((b) => b.classList.remove("active"));
            btn.classList.add("active");
            const filter = btn.getAttribute("data-filter");

            projectCards.forEach((card) => {
                const cats = (card.getAttribute("data-category") || "").split(" ");
                const show = filter === "all" || cats.includes(filter);
                card.classList.toggle("hide", !show);
                if (show) {
                    card.classList.remove("in-view");
                    requestAnimationFrame(() => card.classList.add("in-view"));
                }
            });
        });
    });

    // 10. Copy Email Button
    const copyEmailBtn = document.getElementById("copyEmailBtn");
    if (copyEmailBtn && navigator.clipboard) {
        copyEmailBtn.addEventListener("click", async () => {
            try {
                await navigator.clipboard.writeText("khakhariakrinal1255@gmail.com");
                copyEmailBtn.innerHTML = "<i class='bx bx-check'></i>";
                setTimeout(() => {
                    copyEmailBtn.innerHTML = "<i class='bx bx-copy'></i>";
                }, 1800);
            } catch (_) {
                // Ignore clipboard errors in restricted contexts
            }
        });
    }

    // 11. Dynamic Footer Year
    const yearEl = document.getElementById("year");
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());

    // 12. Contact Form Submission
    const contactForm = document.getElementById("contactForm");
    if (contactForm) {
        contactForm.addEventListener("submit", async (event) => {
            event.preventDefault();

            const name = document.getElementById("name").value.trim();
            const email = document.getElementById("email").value.trim();
            const message = document.getElementById("messageText").value.trim();
            const responseMessage = document.getElementById("responseMessage");

            if (!name || !email || !message) {
                responseMessage.innerText = "All fields are required!";
                responseMessage.style.color = "#ff6b6b";
                return;
            }

            responseMessage.innerText = "Sending message...";
            responseMessage.style.color = "#00eeff";

            const configuredApiUrl =
                document.querySelector('meta[name="portfolio-api-url"]')?.content.trim();
            const isLocalPreview = /^(localhost|127\.0\.0\.1)$/.test(window.location.hostname);
            const apiUrl = configuredApiUrl || (
                isLocalPreview && window.location.port !== "5000"
                    ? `${window.location.protocol}//${window.location.hostname}:5000/api`
                    : `${window.location.origin}/api`
            );

            try {
                const response = await fetch(apiUrl, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ name, email, message })
                });

                const result = await response.json();
                if (response.ok) {
                    responseMessage.innerText = result.message || "Message saved successfully.";
                    responseMessage.style.color = "#2ef2b8";
                    contactForm.reset();
                } else {
                    responseMessage.innerText = result.error || "Failed to send message!";
                    responseMessage.style.color = "#ff6b6b";
                }
            } catch (error) {
                responseMessage.innerText = "Backend server offline — please email khakhariakrinal1255@gmail.com directly.";
                responseMessage.style.color = "#ffd166";
            }
        });
    }
});