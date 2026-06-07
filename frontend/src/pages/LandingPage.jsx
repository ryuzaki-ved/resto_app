import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChefHat, TrendingUp, Users, ShoppingCart, Store, CheckCircle, ArrowRight, Smartphone, Loader, Play, Sparkles } from 'lucide-react';
import APP_CONFIG, { applyThemeToDocument } from '../config/app.config';
import '../styles/LandingPage.css';

const API = APP_CONFIG.API_BASE_URL;

export default function LandingPage({ onLogin, onLogout, user, business }) {
  const navigate = useNavigate();
  const [demoLoading, setDemoLoading] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const antigravityRef = React.useRef(null);
  const particleCanvasRef = React.useRef(null);

  // ✅ Same parallax mouse tracking — unchanged
  const handleAntigravityMouseMove = (e) => {
    if (!antigravityRef.current) return;
    const rect = antigravityRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;
    const percentX = x / rect.width;
    const percentY = y / rect.height;
    const fx = percentX * 36;
    const fy = percentY * 36;
    const mx = percentX * -24;
    const my = percentY * -24;
    antigravityRef.current.style.setProperty('--parallax-x-female', `${fx}px`);
    antigravityRef.current.style.setProperty('--parallax-y-female', `${fy}px`);
    antigravityRef.current.style.setProperty('--parallax-x-male', `${mx}px`);
    antigravityRef.current.style.setProperty('--parallax-y-male', `${my}px`);
  };

  const handleAntigravityMouseLeave = () => {
    if (!antigravityRef.current) return;
    antigravityRef.current.style.setProperty('--parallax-x-female', '0px');
    antigravityRef.current.style.setProperty('--parallax-y-female', '0px');
    antigravityRef.current.style.setProperty('--parallax-x-male', '0px');
    antigravityRef.current.style.setProperty('--parallax-y-male', '0px');
  };

  // ✅ Same particle canvas — unchanged
  React.useEffect(() => {
    const canvas = particleCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animationId;

    const resizeCanvas = () => {
      canvas.width = canvas.parentElement.clientWidth;
      canvas.height = canvas.parentElement.clientHeight;
    };
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const particles = [];
    const particleCount = 45;
    for (let i = 0; i < particleCount; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        size: Math.random() * 2 + 0.6,
        speedY: -(Math.random() * 0.35 + 0.1),
        speedX: (Math.random() * 0.2 - 0.1),
        opacity: Math.random() * 0.5 + 0.25,
      });
    }

    const animateParticles = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach((p) => {
        ctx.fillStyle = `rgba(212, 175, 55, ${p.opacity})`;
        ctx.shadowColor = 'rgba(212, 175, 55, 0.4)';
        ctx.shadowBlur = 4;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        p.opacity += (Math.random() * 0.08 - 0.04);
        if (p.opacity < 0.2) p.opacity = 0.2;
        if (p.opacity > 0.85) p.opacity = 0.85;
        p.y += p.speedY;
        p.x += p.speedX;
        if (p.y < 0) { p.y = canvas.height; p.x = Math.random() * canvas.width; }
        if (p.x < 0 || p.x > canvas.width) { p.x = Math.random() * canvas.width; }
      });
      ctx.shadowBlur = 0;
      animationId = requestAnimationFrame(animateParticles);
    };

    animateParticles();

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      cancelAnimationFrame(animationId);
    };
  }, []);

  // ✅ Same scroll + intersection observer — unchanged
  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll);

    const root = document.documentElement;
    root.style.setProperty('--background-color', '#FFF8F0');
    root.style.setProperty('--primary-color', '#4A0E0E');
    root.style.setProperty('--accent-color', '#D4AF37');
    root.style.setProperty('--surface-color', '#ffffff');

    const observerOptions = { root: null, threshold: 0.1, rootMargin: "0px 0px -50px 0px" };
    const handleIntersect = (entries) => {
      entries.forEach(entry => { if (entry.isIntersecting) entry.target.classList.add('active'); });
    };
    const observer = new IntersectionObserver(handleIntersect, observerOptions);
    const targets = document.querySelectorAll('.reveal-on-scroll');
    targets.forEach(target => observer.observe(target));

    return () => {
      window.removeEventListener('scroll', handleScroll);
      targets.forEach(target => observer.unobserve(target));
      if (user && business?.theme) {
        applyThemeToDocument(business.theme);
      } else {
        applyThemeToDocument(APP_CONFIG.THEME);
      }
    };
  }, [business, user]);

  // ✅ Updated — demo login now uses fetch instead of utils/api
  const handleDemoLogin = async () => {
    if (user) { navigate('/dashboard'); return; }
    setDemoLoading(true);
    try {
      const res = await fetch(`${API}/auth/demo-login`, { method: 'POST' });
      const data = await res.json();
      if (res.ok) {
        const { token, user: demoUser, business: demoBusiness } = data;
        onLogin(token, demoUser, demoBusiness);
        navigate('/dashboard');
      } else {
        alert(data.error || 'Failed to start demo. Please try again.');
      }
    } catch (err) {
      console.error('Demo login failed:', err);
      alert('Failed to connect to server. Please try again.');
    } finally {
      setDemoLoading(false);
    }
  };

  const handleLogoutClick = () => {
    localStorage.removeItem('authToken');
    localStorage.removeItem('user');
    localStorage.removeItem('business');
    onLogout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-[#FFF8F0] text-gray-900 font-sans overflow-x-hidden">

      {/* ✅ Navbar — unchanged */}
      <nav className={`landing-nav ${scrolled ? 'landing-nav-scrolled' : ''} flex justify-between items-center px-6 md:px-10`}>
        <div className="landing-nav-brand flex items-center gap-2">
          <span className="landing-logo text-3xl filter drop-shadow-md">{APP_CONFIG.APP_LOGO}</span>
          <span className="landing-logo-text text-2xl font-display font-extrabold tracking-tight">Danapani</span>
        </div>
        <div className="landing-nav-links hidden md:flex">
          <a href="#services" className="landing-nav-link">Services</a>
          <a href="#waiter-showcase" className="landing-nav-link">Hospitality</a>
          <a href="#chef-designed" className="landing-nav-link">Design</a>
          <a href="#integrations" className="landing-nav-link">Integrations</a>
          <a href="#features" className="landing-nav-link">Features</a>
          <a href="#team" className="landing-nav-link">Team</a>
        </div>
        <div className="landing-nav-actions flex items-center">
          {user ? (
            <>
              <button onClick={handleLogoutClick} className="landing-nav-button landing-nav-logout">Log Out</button>
              <Link to="/dashboard" className="landing-nav-button landing-nav-primary">Dashboard</Link>
            </>
          ) : (
            <>
              <Link to="/login" className="landing-nav-button landing-nav-link-button">Log In</Link>
              <Link to="/signup" className="landing-nav-button landing-nav-primary">Join Free</Link>
            </>
          )}
        </div>
      </nav>

      {/* ✅ Hero — unchanged */}
      <header className="relative pt-64 pb-12 bg-[#FFF8F0] overflow-hidden text-center">
        <div className="absolute left-1/4 top-10 w-[300px] h-[300px] rounded-full radial-halo-gold opacity-30 z-0"></div>
        <div className="absolute right-1/4 top-20 w-[300px] h-[300px] rounded-full radial-halo-burgundy opacity-10 z-0 animate-pulse"></div>
        <div className="relative z-10 container mx-auto px-6 md:px-12 max-w-4xl flex flex-col items-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#4A0E0E]/5 border border-[#4A0E0E]/10 text-[#4A0E0E] text-xs font-semibold mb-8 uppercase tracking-widest pulse-glow-gold max-w-fit">
            <Sparkles size={14} className="text-[#D4AF37] animate-pulse" /> ✨ Elite Restaurant Management
          </div>
          <h1 className="text-4xl md:text-6xl font-display font-extrabold text-[#4A0E0E] leading-tight mb-8 max-w-3xl">
            Elevate Your <span className="text-[#D4AF37] font-extrabold">Hospitality</span> Experience.
          </h1>
          <p className="text-lg md:text-xl text-gray-700 mb-12 max-w-2xl font-light leading-relaxed">
            Danapani integrates billing, inventory control, automated kitchens, and profit metrics into a unified ecosystem crafted specifically for fine dining, hotels, and vibrant cafes.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            {user ? (
              <>
                <button onClick={handleLogoutClick} className="bg-red-600 hover:bg-red-700 text-white px-8 py-4 rounded-full font-bold text-lg text-center shadow-xl transform hover:-translate-y-1 transition-all duration-300 flex items-center justify-center gap-2">
                  End Demo / Log Out
                </button>
                <Link to="/dashboard" className="bg-[#4A0E0E] hover:bg-[#631414] text-white px-8 py-4 rounded-full font-bold text-lg text-center shadow-xl transform hover:-translate-y-1 transition-all duration-300 flex items-center justify-center gap-2">
                  Go to Dashboard <ArrowRight size={20} />
                </Link>
              </>
            ) : (
              <>
                <Link to="/signup" className="bg-[#4A0E0E] hover:bg-[#631414] text-white px-8 py-4 rounded-full font-bold text-lg text-center shadow-xl transform hover:-translate-y-1 transition-all duration-300 flex items-center justify-center gap-2">
                  Get Started Free <ArrowRight size={20} />
                </Link>
                <button
                  onClick={handleDemoLogin}
                  disabled={demoLoading}
                  className="bg-[#FFF8F0] border border-[#4A0E0E]/20 text-[#4A0E0E] px-8 py-4 rounded-full font-bold text-lg text-center transition-all duration-300 flex items-center justify-center gap-2 hover:bg-[#4A0E0E]/5"
                >
                  {demoLoading ? <Loader className="animate-spin" size={20} /> : <Play size={20} className="text-[#D4AF37]" />}
                  {demoLoading ? 'Starting Demo...' : 'Try Live Demo'}
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* ✅ Video Banner — unchanged */}
      <div className="container mx-auto px-6 md:px-12 pb-32 bg-[#FFF8F0]">
        <div className="video-banner-container max-w-5xl mx-auto">
          <div className="w-full h-[320px] md:h-[420px] bg-[#E5E7EB] dark:bg-[#374151] rounded-2xl flex flex-col items-center justify-center gap-4 text-[#4B5563] dark:text-[#9CA3AF] border-2 border-dashed border-[#9CA3AF]">
            <Play size={48} className="text-[#9CA3AF] animate-pulse" />
            <span className="text-xl font-bold tracking-wider uppercase font-sans">Banner Video Plays Here</span>
          </div>
          <div className="video-scroll-indicator">↓</div>
        </div>
      </div>

      {/* ✅ Waiter Showcase — unchanged */}
      <section id="waiter-showcase" className="py-36 bg-white border-b border-gray-100 relative overflow-hidden min-h-[600px]">
        <div className="absolute right-0 top-1/4 w-[350px] h-[350px] rounded-full radial-halo-gold opacity-45 z-0"></div>
        <div className="absolute -left-20 bottom-1/4 w-[350px] h-[350px] rounded-full radial-halo-burgundy opacity-20 z-0"></div>
        <div className="container mx-auto px-6 md:px-12 grid lg:grid-cols-12 items-center gap-12 relative z-20">
          <div className="lg:col-span-7 text-left reveal-on-scroll">
            <span className="text-[#D4AF37] font-semibold tracking-widest text-xs uppercase block mb-4">✨ Tableside Hospitality</span>
            <h2 className="text-4xl md:text-5xl font-display font-extrabold text-[#4A0E0E] mb-8">Deliver Elite Tableside Service</h2>
            <p className="text-lg text-gray-700 mb-10 font-light leading-relaxed">
              Empower your hosts and waitstaff to process orders directly at the table. Our mobile-optimized ordering interfaces sync instantly with the kitchen display system (KDS) and POS ledger, boosting dining table turnover by 35%.
            </p>
            <div className="border-l-4 border-[#D4AF37] pl-4 py-1 mb-10 italic text-gray-600 text-sm leading-relaxed">
              "Danapani's digital tableside service speeds up order entry and helps our servers coordinate directly with the kitchen staff, increasing average table tips by 20%."
            </div>
            <div className="grid grid-cols-3 gap-4 p-5 bg-[#FFF8F0]/80 border border-[#D4AF37]/25 rounded-2xl mb-10">
              <div className="text-center border-r border-[#4A0E0E]/15 last:border-none">
                <span className="block text-2xl md:text-3xl font-extrabold text-[#4A0E0E]">35%</span>
                <span className="text-[10px] md:text-xs text-gray-500 uppercase tracking-wider font-semibold">Table Turnover</span>
              </div>
              <div className="text-center border-r border-[#4A0E0E]/15 last:border-none">
                <span className="block text-2xl md:text-3xl font-extrabold text-[#4A0E0E]">12m</span>
                <span className="text-[10px] md:text-xs text-gray-500 uppercase tracking-wider font-semibold">Avg Ticket Time</span>
              </div>
              <div className="text-center last:border-none">
                <span className="block text-2xl md:text-3xl font-extrabold text-[#4A0E0E]">99.9%</span>
                <span className="text-[10px] md:text-xs text-gray-500 uppercase tracking-wider font-semibold">Bill Accuracy</span>
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-6 mb-10">
              <div className="flex items-start gap-3">
                <CheckCircle className="text-[#D4AF37] shrink-0 mt-1" size={20} />
                <div>
                  <h4 className="font-bold text-[#4A0E0E] text-base mb-1">Instant Kitchen Sync</h4>
                  <p className="text-gray-600 text-sm leading-snug">Orders go straight from tableside tablet to the chef's station, eliminating delay.</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <CheckCircle className="text-[#D4AF37] shrink-0 mt-1" size={20} />
                <div>
                  <h4 className="font-bold text-[#4A0E0E] text-base mb-1">Single-Click Billing</h4>
                  <p className="text-gray-600 text-sm leading-snug">Generate GST-compliant bills and accept contactless cards or QR codes instantly.</p>
                </div>
              </div>
            </div>
            <div className="flex flex-wrap gap-4">
              <Link to="/signup" className="bg-[#4A0E0E] hover:bg-[#631414] text-white font-bold px-8 py-3.5 rounded-full shadow-lg transition-all duration-300 hover:scale-105">Empower Your Staff</Link>
              <button onClick={handleDemoLogin} className="border border-[#4A0E0E]/20 text-[#4A0E0E] hover:bg-[#FFF8F0] font-bold px-8 py-3.5 rounded-full transition-all duration-300">Try Waiter Demo</button>
            </div>
          </div>
          <div className="lg:col-span-5 flex items-center justify-center">
            <div className="w-[300px] h-[300px] md:w-[350px] md:h-[350px] bg-[#FFF0E5] rounded-3xl flex items-center justify-center shadow-xl border border-[#FDBA74]/30 relative overflow-hidden group">
              <div className="absolute inset-0 bg-gradient-to-tr from-[#FFEDD5] to-transparent opacity-60"></div>
              <ChefHat size={120} className="text-[#EA580C] relative z-10 transform group-hover:scale-110 transition-transform duration-500 filter drop-shadow-md" />
            </div>
          </div>
        </div>
      </section>

      {/* ✅ Antigravity Section — unchanged */}
      <section
        id="antigravity-showcase"
        ref={antigravityRef}
        onMouseMove={handleAntigravityMouseMove}
        onMouseLeave={handleAntigravityMouseLeave}
        className="antigravity-section"
      >
        <div className="wave-divider wave-divider-top">
          <svg data-name="Layer 1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 120" preserveAspectRatio="none">
            <path d="M321.39,56.44c58-10.79,114.16-30.13,172-41.86,82.39-16.72,168.19-17.73,250.45-.39C823.78,31,906.67,72,985.66,92.83c70.05,18.48,146.53,26.09,214.34,3V0H0V120H0V56.44Z" className="shape-fill"></path>
          </svg>
        </div>
        <div className="cosmic-bg-overlay">
          <canvas ref={particleCanvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />
          <div className="cosmic-nebula-1"></div>
          <div className="cosmic-nebula-2"></div>
          <div className="light-streak" style={{ left: '20%', animationDelay: '0s', animationDuration: '14s' }}></div>
          <div className="light-streak" style={{ left: '50%', animationDelay: '4s', animationDuration: '18s' }}></div>
          <div className="light-streak" style={{ left: '80%', animationDelay: '2s', animationDuration: '16s' }}></div>
        </div>
        <div className="container mx-auto px-6 md:px-12 relative z-20">
          <div className="grid lg:grid-cols-12 items-center gap-12 lg:gap-8">
            <div className="lg:col-span-4 text-left reveal-on-scroll">
              <span className="text-[#D4AF37] font-bold tracking-widest text-xs uppercase block mb-4">✦ Zero-Gravity Kitchens</span>
              <h2 className="text-3xl md:text-4xl font-display font-extrabold text-white mb-6 leading-tight">
                Flawless <span className="text-gradient-gold">Culinary Artistry</span>
              </h2>
              <p className="text-gray-300 mb-8 font-light text-base leading-relaxed">
                Step into a kitchen where systems drift out of the way, allowing pure flavor and technique to shine. Danapani's automated station dispatch keeps your culinary line perfectly weightless under pressure.
              </p>
              <div className="space-y-6">
                <div className="premium-list-item">
                  <h4 className="font-bold text-white text-base mb-1">Dynamic Recipe Scaling</h4>
                  <p className="text-gray-400 text-sm">Instantly adjust portion dimensions for heavy tables without chef friction.</p>
                </div>
                <div className="premium-list-item">
                  <h4 className="font-bold text-white text-base mb-1">Weightless Station Routing</h4>
                  <p className="text-gray-400 text-sm">Tickets glide seamlessly to the prep lines, eliminating kitchen verbal chaos.</p>
                </div>
              </div>
            </div>
            <div className="lg:col-span-4 flex flex-col items-center justify-center relative">
              <div className="floating-stage-container select-none">
                <div className="antigravity-card-wrapper wrapper-female" style={{ left: 'calc(50% - 150px)', top: '100px' }}>
                  <div className="levitate-inner-female">
                    <div className="floating-chef-card">
                      <div className="card-badge">Creation</div>
                      <h3 className="card-title">Culinary Design</h3>
                      <p className="card-subtitle">Zero-Gravity Kitchen Console</p>
                    </div>
                  </div>
                  <div className="ground-glow-container">
                    <div className="reflection-glow glow-female"></div>
                  </div>
                </div>
                <div className="antigravity-card-wrapper wrapper-male" style={{ right: 'calc(50% - 150px)', bottom: '100px' }}>
                  <div className="levitate-inner-male">
                    <div className="floating-chef-card">
                      <div className="card-badge">Service</div>
                      <h3 className="card-title">Hospitality Sync</h3>
                      <p className="card-subtitle">Frictionless Billing Terminal</p>
                    </div>
                  </div>
                  <div className="ground-glow-container">
                    <div className="reflection-glow glow-male"></div>
                  </div>
                </div>
              </div>
              <div className="text-center mt-4">
                <span className="text-xs text-[#D4AF37]/60 italic tracking-wider animate-pulse">
                  ✦ Move your cursor to experience the zero-gravity parallax field ✦
                </span>
              </div>
            </div>
            <div className="lg:col-span-4 text-left reveal-on-scroll">
              <span className="text-[#D4AF37] font-bold tracking-widest text-xs uppercase block mb-4">✦ Weightless Hospitality</span>
              <h2 className="text-3xl md:text-4xl font-display font-extrabold text-white mb-6 leading-tight">
                Futuristic <span className="text-gradient-gold">Guest Logistics</span>
              </h2>
              <p className="text-gray-300 mb-8 font-light text-base leading-relaxed">
                Connect the dining room to the POS ledger with frictionless, digital accuracy. Keep payments, orders, and tableside guest profiles floating together inside one cloud ledger.
              </p>
              <div className="space-y-6">
                <div className="premium-list-item">
                  <h4 className="font-bold text-white text-base mb-1">One-Click Tableside Settlement</h4>
                  <p className="text-gray-400 text-sm">Process contactless cards, split accounts, or generate QR bills instantly.</p>
                </div>
                <div className="premium-list-item">
                  <h4 className="font-bold text-white text-base mb-1">Live Profit Analytics</h4>
                  <p className="text-gray-400 text-sm">Monitor food costs, active table billing, and margins on a live cloud matrix.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="wave-divider wave-divider-bottom">
          <svg data-name="Layer 1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 120" preserveAspectRatio="none">
            <path d="M321.39,56.44c58-10.79,114.16-30.13,172-41.86,82.39-16.72,168.19-17.73,250.45-.39C823.78,31,906.67,72,985.66,92.83c70.05,18.48,146.53,26.09,214.34,3V0H0V120H0V56.44Z" className="shape-fill"></path>
          </svg>
        </div>
      </section>

      {/* ✅ Services Section — Updated to Package A, B, C */}
      <section id="services" className="py-36 bg-white relative overflow-hidden">
        <div className="container mx-auto px-6 md:px-12">
          <div className="text-center mb-20 reveal-on-scroll">
            <span className="text-[#D4AF37] font-semibold tracking-widest text-xs uppercase block mb-4">Service Plans</span>
            <h2 className="text-4xl md:text-5xl font-display font-extrabold text-[#4A0E0E] mb-6">Our Packages</h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto font-light">Choose the perfect package to scale your restaurant, cafe, or hotel effortlessly.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
            {APP_CONFIG.SUBSCRIPTION_PLANS.map((plan, idx) => (
              <div
                key={plan.id}
                className={`reveal-on-scroll reveal-delay-${(idx + 1) * 100} relative bg-white rounded-3xl p-8 border-2 transition-all duration-500 hover:-translate-y-4 hover:shadow-2xl group ${plan.recommended ? 'border-[#D4AF37] shadow-xl' : 'border-gray-100 shadow-md'}`}
              >
                {plan.recommended && (
                  <div className="absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-[#D4AF37] text-[#4A0E0E] px-5 py-1 rounded-full text-xs font-extrabold shadow-lg uppercase tracking-wider">
                    Most Popular
                  </div>
                )}
                <h3 className="text-2xl font-bold text-[#4A0E0E] mb-2">{plan.name}</h3>
                <p className="text-gray-500 mb-4 text-sm min-h-[48px]">{plan.tagline}</p>

                {/* ✅ Package Limits */}
                <div className="bg-[#FFF8F0] rounded-xl p-4 mb-6 border border-[#D4AF37]/20">
                  <div className="flex justify-between text-xs text-gray-600 mb-2">
                    <span>👥 Staff</span>
                    <strong>{plan.limits.userLimit === 999 ? 'Unlimited' : plan.limits.userLimit}</strong>
                  </div>
                  <div className="flex justify-between text-xs text-gray-600 mb-2">
                    <span>🍕 Menu Items</span>
                    <strong>{plan.limits.menuItemLimit === 999 ? 'Unlimited' : plan.limits.menuItemLimit}</strong>
                  </div>
                  <div className="flex justify-between text-xs text-gray-600">
                    <span>🪑 Tables</span>
                    <strong>{plan.limits.tableLimit === 999 ? 'Unlimited' : plan.limits.tableLimit}</strong>
                  </div>
                </div>

                <ul className="space-y-4 mb-8 border-t border-gray-100 pt-6">
                  {plan.features.map((feature, fIdx) => (
                    <li key={fIdx} className="flex items-start gap-3">
                      <CheckCircle className="text-emerald-600 shrink-0 mt-0.5" size={18} />
                      <span className="text-gray-700 text-sm leading-tight">{feature}</span>
                    </li>
                  ))}
                </ul>

                <Link
                  to="/signup"
                  className={`block w-full py-3 rounded-xl font-bold text-center transition-all duration-300 ${plan.recommended ? 'bg-[#4A0E0E] text-white hover:bg-[#631414] shadow-lg' : 'bg-gray-100 text-gray-900 hover:bg-gray-200'}`}
                >
                  Select {plan.name}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ✅ Chef Designed Section — unchanged */}
      <section id="chef-designed" className="py-40 bg-[#FFF8F0] overflow-hidden relative border-y border-[#4A0E0E]/10">
        <div className="absolute -left-40 top-1/4 w-[450px] h-[450px] rounded-full radial-halo-gold opacity-45"></div>
        <div className="absolute -right-40 bottom-1/4 w-[450px] h-[450px] rounded-full radial-halo-burgundy opacity-35"></div>
        <div className="container mx-auto px-6 md:px-12 relative z-10">
          <div className="text-center mb-24 reveal-on-scroll">
            <span className="text-[#D4AF37] font-semibold tracking-widest text-xs uppercase block mb-4">Artistry Meets Systems</span>
            <h2 className="text-4xl md:text-5xl font-display font-extrabold text-[#4A0E0E] mb-8">Crafted for Culinary Masters</h2>
            <div className="w-24 h-1 bg-gradient-to-r from-[#4A0E0E] via-[#D4AF37] to-transparent mx-auto mb-10"></div>
            <p className="text-lg text-gray-700 max-w-2xl mx-auto font-light leading-relaxed">
              We believe a restaurant is an art studio. Our interface is designed to disappear into the kitchen, providing continuous, elegant assistance so chefs can focus on their culinary craft.
            </p>
          </div>
          <div className="grid md:grid-cols-2 gap-12 max-w-5xl mx-auto mt-12 px-2">
            <div className="reveal-on-scroll reveal-delay-100 bg-white p-8 rounded-3xl shadow-xl border border-gold-subtle hover-perspective flex flex-col md:flex-row items-center gap-6">
              <div className="w-full md:w-1/2 overflow-hidden rounded-2xl border border-gray-100 bg-[#FFF8F0] relative h-56 flex items-center justify-center">
                <ChefHat size={80} className="text-[#4A0E0E] opacity-80" />
                <div className="absolute inset-0 shadow-inner rounded-2xl pointer-events-none"></div>
              </div>
              <div className="w-full md:w-1/2 flex flex-col justify-between">
                <div>
                  <div className="inline-block px-3 py-1 rounded-full bg-[#FFF8F0] border border-[#D4AF37]/30 text-[#4A0E0E] text-xs font-semibold uppercase tracking-wider mb-3">Kitchen Display</div>
                  <h3 className="text-2xl font-bold text-[#4A0E0E] mb-3">The Art of Creation</h3>
                  <p className="text-gray-600 text-sm leading-relaxed mb-4">Optimize station ticketing, recipe tracking, and preparation times. Designed to reduce errors and enable kitchen displays to shine under active kitchen stress.</p>
                </div>
                <div className="flex items-center gap-2 text-xs font-bold text-[#D4AF37]">
                  <span>REDUCE TICKET TIMINGS</span> <CheckCircle size={14} className="text-[#4A0E0E]" />
                </div>
              </div>
            </div>
            <div className="reveal-on-scroll reveal-delay-300 bg-white p-8 rounded-3xl shadow-xl border border-gold-subtle hover-perspective flex flex-col md:flex-row items-center gap-6">
              <div className="w-full md:w-1/2 overflow-hidden rounded-2xl border border-gray-100 bg-[#FFF8F0] relative h-56 flex items-center justify-center">
                <Users size={80} className="text-[#4A0E0E] opacity-80" />
                <div className="absolute inset-0 shadow-inner rounded-2xl pointer-events-none"></div>
              </div>
              <div className="w-full md:w-1/2 flex flex-col justify-between">
                <div>
                  <div className="inline-block px-3 py-1 rounded-full bg-[#FFF8F0] border border-[#D4AF37]/30 text-[#4A0E0E] text-xs font-semibold uppercase tracking-wider mb-3">Service & Billing</div>
                  <h3 className="text-2xl font-bold text-[#4A0E0E] mb-3">The Art of Service</h3>
                  <p className="text-gray-600 text-sm leading-relaxed mb-4">Empower your front-of-house waiters, tableside hosts, and delivery partners with simple ordering interfaces synchronized instantly with the central ledger.</p>
                </div>
                <div className="flex items-center gap-2 text-xs font-bold text-[#D4AF37]">
                  <span>DELIVER PREMIUM HOSPITALITY</span> <CheckCircle size={14} className="text-[#4A0E0E]" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ✅ Integrations — unchanged */}
      <section id="integrations" className="py-36 bg-[#2D0606] text-white relative overflow-hidden">
        <div className="absolute -right-20 -top-20 w-96 h-96 bg-[#D4AF37] rounded-full mix-blend-multiply filter blur-3xl opacity-10"></div>
        <div className="absolute -left-20 -bottom-20 w-96 h-96 bg-[#4A0E0E] rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse"></div>
        <div className="container mx-auto px-6 md:px-12 relative z-10 flex flex-col lg:flex-row items-center justify-between gap-12">
          <div className="lg:w-1/2 reveal-on-scroll">
            <span className="text-[#D4AF37] font-semibold tracking-widest text-xs uppercase block mb-4">Multi-Channel Sync</span>
            <h2 className="text-4xl md:text-5xl font-display font-extrabold mb-8 leading-tight">Manage All Your Orders in <span className="text-gradient-gold">One Place</span></h2>
            <div className="w-20 h-1 bg-[#D4AF37] mb-10"></div>
            <p className="text-lg text-gray-300 mb-10 font-light leading-relaxed">Don't juggle between multiple tablets. Owners can seamlessly manage incoming orders from Swiggy, Zomato, and other third-party apps directly within the Danapani application.</p>
            <ul className="space-y-4 mb-10">
              <li className="flex items-center gap-3 text-base text-gray-200"><CheckCircle className="text-[#D4AF37]" size={20} /> Centralized Order Dashboard</li>
              <li className="flex items-center gap-3 text-base text-gray-200"><CheckCircle className="text-[#D4AF37]" size={20} /> Auto-sync menus & prices</li>
              <li className="flex items-center gap-3 text-base text-gray-200"><CheckCircle className="text-[#D4AF37]" size={20} /> Comprehensive sales reports</li>
            </ul>
          </div>
          <div className="lg:w-1/2 flex justify-center reveal-on-scroll reveal-delay-200">
            <div className="relative group w-full max-w-md select-none">
              <div className="absolute inset-0 bg-gradient-to-r from-[#D4AF37] to-[#4A0E0E] rounded-3xl transform rotate-3 group-hover:rotate-6 transition-transform duration-500 opacity-70 z-0"></div>
              <img src="https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&q=80&w=600" alt="Manage Orders Hub" className="relative rounded-3xl shadow-2xl object-cover h-96 w-full transform -rotate-3 group-hover:rotate-0 transition-transform duration-500 pulse-glow-gold z-10" />
            </div>
          </div>
        </div>
      </section>

      {/* ✅ Features — unchanged */}
      <section id="features" className="py-36 bg-white relative">
        <div className="container mx-auto px-6 md:px-12">
          <div className="text-center mb-24 reveal-on-scroll">
            <span className="text-[#D4AF37] font-semibold tracking-widest text-xs uppercase block mb-4">Comprehensive Capabilities</span>
            <h2 className="text-4xl md:text-5xl font-display font-extrabold text-[#4A0E0E] mb-6">Our Core Goals & Features</h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto font-light">Everything you need to run a highly profitable and efficient hospitality business.</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            <FeatureCard icon={<Store size={36} className="text-[#4A0E0E]" />} title="Inventory Management" description="Keep track of your stock levels in real-time. Never run out of essential ingredients during rush hours." image="https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&q=80&w=400" delayClass="reveal-delay-100" />
            <FeatureCard icon={<ShoppingCart size={36} className="text-[#4A0E0E]" />} title="Billing Software" description="Fast, reliable, and GST-compliant billing system designed to handle heavy loads with zero downtime." image="https://images.unsplash.com/photo-1556740738-b6a63e27c4df?auto=format&fit=crop&q=80&w=400" delayClass="reveal-delay-200" />
            <FeatureCard icon={<TrendingUp size={36} className="text-[#4A0E0E]" />} title="Profited Data & Analytics" description="Get deep insights into your sales, best-selling items, and profit margins with beautiful interactive charts." image="https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&q=80&w=400" delayClass="reveal-delay-300" />
            <FeatureCard icon={<Smartphone size={36} className="text-[#4A0E0E]" />} title="Social Media Marketing" description="Built-in tools to help you run promotions, manage your social presence, and attract more customers." image="https://images.unsplash.com/photo-1611162617474-5b21e879e113?auto=format&fit=crop&q=80&w=400" delayClass="reveal-delay-100" />
            <FeatureCard icon={<ChefHat size={36} className="text-[#4A0E0E]" />} title="Kitchen Display System" description="Route orders directly to the kitchen. Improve ticket times and reduce errors significantly." image="https://images.unsplash.com/photo-1577219491135-ce391730fb2c?auto=format&fit=crop&q=80&w=400" delayClass="reveal-delay-200" />
            <FeatureCard icon={<Users size={36} className="text-[#4A0E0E]" />} title="Staff Management" description="Manage shifts, permissions, and performance for all your waiters, chefs, and managers." image="https://images.unsplash.com/photo-1600880292203-757bb62b4baf?auto=format&fit=crop&q=80&w=400" delayClass="reveal-delay-300" />
          </div>
        </div>
      </section>

      {/* ✅ Team — unchanged */}
      <section id="team" className="py-36 bg-[#FFF8F0] border-t border-gray-100">
        <div className="container mx-auto px-6 md:px-12 text-center">
          <div className="mb-20 reveal-on-scroll">
            <span className="text-[#D4AF37] font-semibold tracking-widest text-xs uppercase block mb-4">Our Innovators</span>
            <h2 className="text-4xl md:text-5xl font-display font-extrabold text-[#4A0E0E] mb-6">Meet Our Team</h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto font-light">The passionate minds behind Danapani.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-12 max-w-5xl mx-auto">
            <TeamMember role="Founder & CEO" delayClass="reveal-delay-100" />
            <TeamMember role="Head of Product" delayClass="reveal-delay-200" />
            <TeamMember role="Lead Developer" delayClass="reveal-delay-300" />
          </div>
        </div>
      </section>

      {/* ✅ Contact — unchanged */}
      <section id="contact" className="py-36 bg-[#2D0606] text-white relative">
        <div className="container mx-auto px-6 md:px-12 max-w-4xl relative z-10">
          <div className="text-center mb-16 reveal-on-scroll">
            <span className="text-[#D4AF37] font-semibold tracking-widest text-xs uppercase block mb-4">Get In Touch</span>
            <h2 className="text-4xl font-display font-extrabold mb-6 text-white">Contact Us</h2>
            <p className="text-amber-100/70 text-lg font-light">Have questions? We'd love to hear from you.</p>
          </div>
          <form className="reveal-on-scroll glass-panel-dark p-8 md:p-12 rounded-3xl shadow-2xl border border-white/5 relative overflow-hidden">
            <div className="absolute -right-20 -bottom-20 w-48 h-48 rounded-full radial-halo-gold opacity-15 pointer-events-none"></div>
            <div className="grid md:grid-cols-2 gap-6 mb-6">
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-2 uppercase tracking-wider">Full Name</label>
                <input type="text" className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-[#D4AF37] transition-all duration-300 placeholder-white/20" placeholder="John Doe" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-2 uppercase tracking-wider">Email Address</label>
                <input type="email" className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-[#D4AF37] transition-all duration-300 placeholder-white/20" placeholder="john@example.com" />
              </div>
            </div>
            <div className="mb-6">
              <label className="block text-xs font-semibold text-gray-300 mb-2 uppercase tracking-wider">Message</label>
              <textarea rows="4" className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-[#D4AF37] transition-all duration-300 placeholder-white/20" placeholder="How can we help your business?"></textarea>
            </div>
            <button type="button" className="w-full bg-[#D4AF37] hover:bg-[#c49e27] text-[#4A0E0E] font-extrabold text-lg py-4 rounded-xl shadow-lg transform hover:-translate-y-1 transition-all duration-300">Send Message</button>
          </form>
        </div>
      </section>

      {/* ✅ Footer — unchanged */}
      <footer className="bg-black text-gray-500 py-16 border-t border-white/5">
        <div className="container mx-auto px-6 md:px-12 flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="flex items-center gap-2">
            <span className="text-3xl">{APP_CONFIG.APP_LOGO}</span>
            <span className="text-xl font-display font-extrabold text-white">Danapani</span>
          </div>
          <div className="text-xs">&copy; {new Date().getFullYear()} Danapani Technologies. All rights reserved.</div>
          <div className="flex space-x-6 text-sm">
            <a href="#" className="hover:text-white transition-colors duration-300">Facebook</a>
            <a href="#" className="hover:text-white transition-colors duration-300">Instagram</a>
            <a href="#" className="hover:text-white transition-colors duration-300">Twitter</a>
          </div>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({ icon, title, description, image, delayClass }) {
  return (
    <div className={`reveal-on-scroll ${delayClass || ''} bg-white rounded-3xl overflow-hidden shadow-lg border border-gray-100 feature-hover-loop cursor-pointer flex flex-col h-full`}>
      <div className="h-48 overflow-hidden relative shrink-0">
        <div className="absolute inset-0 bg-black/30 hover:bg-black/10 transition-all duration-300 z-10"></div>
        <img src={image} alt={title} className="w-full h-full object-cover" />
      </div>
      <div className="p-8 flex flex-col justify-between flex-grow">
        <div>
          <div className="mb-4 bg-[#FFF8F0] border border-[#D4AF37]/20 inline-block p-3 rounded-2xl">{icon}</div>
          <h3 className="text-2xl font-bold text-[#4A0E0E] mb-3">{title}</h3>
          <p className="text-gray-600 text-sm leading-relaxed mb-4">{description}</p>
        </div>
        <div className="text-xs font-bold text-[#D4AF37] uppercase tracking-wider flex items-center gap-1 mt-auto">
          Explore Feature <ArrowRight size={14} />
        </div>
      </div>
    </div>
  );
}

function TeamMember({ role, delayClass }) {
  return (
    <div className={`reveal-on-scroll ${delayClass || ''} flex flex-col items-center group`}>
      <div className="relative mb-6">
        <div className="absolute inset-0 rounded-full bg-[#D4AF37] transform scale-0 group-hover:scale-110 transition-transform duration-300 opacity-60"></div>
        <div className="relative w-40 h-40 rounded-full border-4 border-white shadow-xl bg-white flex items-center justify-center">
          <Users size={52} className="text-[#4A0E0E]" />
        </div>
      </div>
      <p className="text-[#D4AF37] font-semibold text-sm tracking-wide">{role}</p>
    </div>
  );
}