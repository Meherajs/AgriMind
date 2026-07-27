import React, { useState, useEffect } from 'react';
import { useScrollAnimation } from '../hooks/useScrollAnimation';
import '../LandingPage.css';

interface LandingPageProps {
  onOpenApp: () => void;
}

interface ProjectItem {
  id: number;
  badge: string;
  title: string;
  description: string;
  image: string;
  stats: { label: string; value: string }[];
}

const PROJECTS_DATA: ProjectItem[] = [
  {
    id: 1,
    badge: 'FEATURED INITIATIVE',
    title: 'Autonomous Solar Rover & Field Surveillance',
    description:
      'Deploying lightweight, zero-emission robotic rovers across 5,000 hectares to monitor individual crop health, measure soil nitrate levels, and eliminate weeds without chemical pesticides.',
    image: '/images/project_rover.png',
    stats: [
      { label: 'CO2 Reduction', value: '84%' },
      { label: 'Chemical Decrease', value: '92%' },
      { label: 'Scan Speed', value: '12 ha/hr' },
    ],
  },
  {
    id: 2,
    badge: 'SMART GREENHOUSE',
    title: 'Closed-Loop Hydroponic Ecosystem',
    description:
      'Next-generation vertical farming facility operating at 95% water recovery efficiency using Gemma AI climate balancing and automated light spectrum optimization.',
    image: '/images/article_vertical_farm.png',
    stats: [
      { label: 'Water Saved', value: '95%' },
      { label: 'Annual Crop Cycles', value: '14x' },
      { label: 'Yield Increase', value: '3.2x' },
    ],
  },
  {
    id: 3,
    badge: 'MICROBIOME RESEARCH',
    title: 'Soil Microbiome & Root Health Engine',
    description:
      'Deep root analysis identifying symbiotic fungal networks and optimizing biological soil additives for high-yield, drought-resistant organic produce.',
    image: '/images/article_microbiome.png',
    stats: [
      { label: 'Soil Health Rating', value: '98/100' },
      { label: 'Nutrient Retention', value: '2.4x' },
      { label: 'Organic Farms', value: '140+' },
    ],
  },
];

interface ArticleItem {
  id: number;
  category: 'Agronomy' | 'AI & Robotics' | 'Smart Irrigation' | 'Sustainability';
  title: string;
  snippet: string;
  image: string;
  date: string;
  readTime: string;
}

const ARTICLES_DATA: ArticleItem[] = [
  {
    id: 1,
    category: 'AI & Robotics',
    title: 'How Multimodal AI Vision Diagnoses Crop Pathology in Seconds',
    snippet:
      'Exploring how deep neural vision models trained on foliage color spectra enable farmers to detect early blight and nutrient deficits before yields are impacted.',
    image: '/images/service_drone_ai.png',
    date: 'Jul 24, 2026',
    readTime: '5 min read',
  },
  {
    id: 2,
    category: 'Agronomy',
    title: 'Unlocking Soil Health: The Role of Microbiome Biodiversity',
    snippet:
      'Healthy soil isn’t just dirt—it’s a living network. Discover how organic fungal inoculants and precision moisture balancing boost root nutrient uptake.',
    image: '/images/article_microbiome.png',
    date: 'Jul 19, 2026',
    readTime: '7 min read',
  },
  {
    id: 3,
    category: 'Smart Irrigation',
    title: 'VPD Dynamics: Optimizing Transpiration Rates in Variable Climates',
    snippet:
      'Vapor Pressure Deficit is the master metric of crop transpiration. Learn how automated sensor feedback loops save millions of gallons of irrigation water.',
    image: '/images/service_greenhouse.png',
    date: 'Jul 12, 2026',
    readTime: '6 min read',
  },
  {
    id: 4,
    category: 'Sustainability',
    title: 'The Rise of Urban Vertical Farming: Scaling Hyper-Local Agriculture',
    snippet:
      'Reducing food miles to food meters: how controlled environment agriculture is transforming city rooftops into high-yield, pesticide-free food hubs.',
    image: '/images/article_vertical_farm.png',
    date: 'Jul 05, 2026',
    readTime: '4 min read',
  },
];

const CATEGORIES = ['All', 'Agronomy', 'AI & Robotics', 'Smart Irrigation', 'Sustainability'] as const;

export const LandingPage: React.FC<LandingPageProps> = ({ onOpenApp }) => {
  useScrollAnimation();

  const [isScrolled, setIsScrolled] = useState(false);
  const [activeProjectIndex, setActiveProjectIndex] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [emailInput, setEmailInput] = useState('');
  const [subscribedMsg, setSubscribedMsg] = useState('');

  // Handle Navbar Background Shift on Scroll
  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 40) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const currentProject = PROJECTS_DATA[activeProjectIndex];

  const handleNextProject = () => {
    setActiveProjectIndex((prev) => (prev + 1) % PROJECTS_DATA.length);
  };

  const handlePrevProject = () => {
    setActiveProjectIndex((prev) => (prev - 1 + PROJECTS_DATA.length) % PROJECTS_DATA.length);
  };

  const filteredArticles = selectedCategory === 'All'
    ? ARTICLES_DATA
    : ARTICLES_DATA.filter((item) => item.category === selectedCategory);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (emailInput.trim()) {
      setSubscribedMsg('Thank you for subscribing! Welcome to the future of Eco-Tech.');
      setEmailInput('');
    }
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Sliding category pill index calculation
  const activeCategoryIndex = CATEGORIES.indexOf(selectedCategory as any);

  return (
    <div className="landing-container">
      {/* ----------------------------------------------------
         1. NAVBAR
         ---------------------------------------------------- */}
      <header className={`navbar ${isScrolled ? 'scrolled' : ''}`}>
        <a href="#hero" className="nav-logo" onClick={(e) => { e.preventDefault(); scrollToSection('hero'); }}>
          <svg className="nav-logo-icon" viewBox="0 0 24 24">
            <path d="M12 2C6.48 2 2 6.48 2 12c0 5.52 4.48 10 10 10s10-4.48 10-10C22 6.48 17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/>
          </svg>
          <span>Harvest.</span>
        </a>

        <ul className="nav-links">
          <li>
            <a className="nav-link" onClick={() => scrollToSection('hero')}>
              Home
            </a>
          </li>
          <li>
            <a className="nav-link" onClick={() => scrollToSection('features')}>
              About us
            </a>
          </li>
          <li>
            <a className="nav-link" onClick={() => scrollToSection('services')}>
              Services
            </a>
          </li>
          <li>
            <a className="nav-link" onClick={() => scrollToSection('projects')}>
              Project
            </a>
          </li>
          <li>
            <a className="nav-link" onClick={() => scrollToSection('articles')}>
              Articles
            </a>
          </li>
        </ul>

        <div className="nav-actions">
          <button className="btn-pill btn-pill-accent" onClick={onOpenApp}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 12h-4l-3 9L9 3l-3 9H2"/>
            </svg>
            <span>Launch AI App</span>
          </button>
        </div>
      </header>

      {/* ----------------------------------------------------
         2. HERO SECTION
         ---------------------------------------------------- */}
      <section id="hero" className="hero-section">
        <img
          src="/images/hero_aerial_farm.png"
          alt="Aerial view of green harvest crop fields"
          className="hero-bg"
        />
        <div className="hero-overlay"></div>

        <div className="hero-content scroll-reveal">
          <h1 className="hero-title">Harvest.</h1>
          <p className="hero-subtitle">
            Pioneering the future of agriculture by integrating advanced technologies and innovative practices.
            Our mission is to create sustainable and efficient farming solutions that ensure a healthy and bountiful harvest for generations to come.
          </p>

          <div style={{ display: 'flex', gap: '16px' }}>
            <button className="btn-pill btn-pill-primary" onClick={onOpenApp}>
              Explore AI Assistant
            </button>
            <button
              className="btn-pill"
              style={{ backgroundColor: 'rgba(255,255,255,0.15)', color: '#FFFFFF', backdropFilter: 'blur(10px)' }}
              onClick={() => scrollToSection('services')}
            >
              Our Solutions
            </button>
          </div>
        </div>

        <div className="hero-scroll-indicator" onClick={() => scrollToSection('stats')}>
          <span>EXPLORE MORE</span>
          <div className="mouse-pill">
            <div className="mouse-wheel"></div>
          </div>
        </div>
      </section>

      {/* ----------------------------------------------------
         3. STATS STRIP
         ---------------------------------------------------- */}
      <section id="stats" className="stats-strip">
        <div className="section-wrapper" style={{ padding: '0 24px' }}>
          <div className="stats-grid">
            <div className="stat-item stagger-child" style={{ '--stagger-index': 0 } as React.CSSProperties}>
              <div className="stat-number">32+</div>
              <div className="stat-label">Patents Registered</div>
            </div>
            <div className="stat-item stagger-child" style={{ '--stagger-index': 1 } as React.CSSProperties}>
              <div className="stat-number">182+</div>
              <div className="stat-label">Global Farms Monitored</div>
            </div>
            <div className="stat-item stagger-child" style={{ '--stagger-index': 2 } as React.CSSProperties}>
              <div className="stat-number">134 K</div>
              <div className="stat-label">Tons Yield Increased</div>
            </div>
            <div className="stat-item stagger-child" style={{ '--stagger-index': 3 } as React.CSSProperties}>
              <div className="stat-number">$15 Billion</div>
              <div className="stat-label">Agricultural Impact</div>
            </div>
          </div>
        </div>
      </section>

      {/* ----------------------------------------------------
         4. FEATURE / VALUE CARDS
         ---------------------------------------------------- */}
      <section id="features" className="features-section">
        <div className="section-wrapper">
          <div className="features-grid">
            <div className="features-left scroll-reveal">
              <span className="section-tag">WHY HARVEST</span>
              <h2 className="section-heading-large">
                Engineering nature for maximum sustainable yield.
              </h2>
              <p className="section-description">
                Our modern eco-tech platform bridges soil microbiome science with artificial intelligence to optimize every square meter of farmland.
              </p>
            </div>

            <div className="features-cards-row">
              <div className="feature-card stagger-child" style={{ '--stagger-index': 0 } as React.CSSProperties}>
                <div className="feature-icon-wrapper">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/>
                    <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>
                  </svg>
                </div>
                <h3 className="feature-title">Precision Agronomy</h3>
                <p className="feature-text">
                  Real-time soil sensors and satellite NDVI metrics for optimal crop nutrition.
                </p>
              </div>

              <div className="feature-card stagger-child" style={{ '--stagger-index': 1 } as React.CSSProperties}>
                <div className="feature-icon-wrapper">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
                  </svg>
                </div>
                <h3 className="feature-title">AI Crop Monitoring</h3>
                <p className="feature-text">
                  Gemma 4 Multimodal leaf & disease diagnosis engine for instant early warnings.
                </p>
              </div>

              <div className="feature-card stagger-child" style={{ '--stagger-index': 2 } as React.CSSProperties}>
                <div className="feature-icon-wrapper">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/>
                  </svg>
                </div>
                <h3 className="feature-title">Smart Irrigation</h3>
                <p className="feature-text">
                  VPD-guided automated watering recommendations tailored to growth stages.
                </p>
              </div>

              <div className="feature-card stagger-child" style={{ '--stagger-index': 3 } as React.CSSProperties}>
                <div className="feature-icon-wrapper">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                  </svg>
                </div>
                <h3 className="feature-title">Zero-Waste Yield</h3>
                <p className="feature-text">
                  Resource usage reduction up to 45% per harvest cycle with zero chemical runoff.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ----------------------------------------------------
         5. SERVICES GRID (STAGGERED / ZIG-ZAG)
         ---------------------------------------------------- */}
      <section id="services" className="services-section">
        <div className="section-wrapper">
          <div style={{ textAlign: 'center', maxWidth: '700px', margin: '0 auto 40px auto' }} className="scroll-reveal">
            <span className="section-tag">SERVICES & ECO-TECH</span>
            <h2 className="section-heading-large">
              Full-spectrum technology tailored for modern agriculture.
            </h2>
          </div>

          <div className="services-list">
            {/* Row 1 */}
            <div className="service-row scroll-reveal">
              <div className="service-content">
                <span className="service-number">01 / MONITORING</span>
                <h3 className="service-title">AI-Powered Field Surveying & Drone Scanning</h3>
                <p className="service-description">
                  High-resolution aerial imagery paired with spectral vision detects early foliage stress weeks before it becomes visible to the human eye. Our drones continuously map canopy coverage and nitrogen distribution.
                </p>
                <div className="service-tags">
                  <span className="service-tag-pill">Multimodal Vision</span>
                  <span className="service-tag-pill">NDVI Index</span>
                  <span className="service-tag-pill">Canopy Mapping</span>
                </div>
                <button className="btn-pill btn-pill-accent" onClick={onOpenApp}>
                  Try Scan Engine
                </button>
              </div>

              <div className="service-media-card">
                <img
                  src="/images/service_drone_ai.png"
                  alt="AI Drone Field Surveying"
                  className="service-media-img"
                />
              </div>
            </div>

            {/* Row 2 (Reverse) */}
            <div className="service-row reverse scroll-reveal">
              <div className="service-content">
                <span className="service-number">02 / AUTOMATION</span>
                <h3 className="service-title">Autonomous Greenhouse Climate & Soil Control</h3>
                <p className="service-description">
                  Dynamic micro-climate adjustment continuously balances VPD, relative humidity, ambient temperature, and light levels to maximize photo-synthetic efficiency and prevent mold outbreaks.
                </p>
                <div className="service-tags">
                  <span className="service-tag-pill">VPD Optimization</span>
                  <span className="service-tag-pill">Hydroponics</span>
                  <span className="service-tag-pill">Climate Loops</span>
                </div>
                <button className="btn-pill btn-pill-accent" onClick={onOpenApp}>
                  Open VPD Calculator
                </button>
              </div>

              <div className="service-media-card">
                <img
                  src="/images/service_greenhouse.png"
                  alt="Automated Greenhouse Interior"
                  className="service-media-img"
                />
              </div>
            </div>

            {/* Row 3 */}
            <div className="service-row scroll-reveal">
              <div className="service-content">
                <span className="service-number">03 / IRRIGATION</span>
                <h3 className="service-title">Closed-Loop Drip & Precision Water Delivery</h3>
                <p className="service-description">
                  Precision targeted fertigation delivers exact moisture and mineral micro-doses directly to active root systems, eliminating evaporation loss and keeping water efficiency above 95%.
                </p>
                <div className="service-tags">
                  <span className="service-tag-pill">Soil Sensors</span>
                  <span className="service-tag-pill">Drip Fertigation</span>
                  <span className="service-tag-pill">Water Metering</span>
                </div>
                <button className="btn-pill btn-pill-accent" onClick={onOpenApp}>
                  Watering Planner
                </button>
              </div>

              <div className="service-media-card">
                <img
                  src="/images/project_rover.png"
                  alt="Solar Autonomous Field Robot"
                  className="service-media-img"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ----------------------------------------------------
         6. PROJECTS SHOWCASE
         ---------------------------------------------------- */}
      <section id="projects" className="projects-section">
        <div className="section-wrapper">
          <div style={{ marginBottom: '40px' }} className="scroll-reveal">
            <span className="section-tag">GLOBAL INITIATIVES</span>
            <h2 className="section-heading-large">Featured Agricultural Projects</h2>
          </div>

          <div className="projects-card-container scroll-reveal">
            <div className="project-media-side">
              <img
                src={currentProject.image}
                alt={currentProject.title}
                className="project-img"
              />
              <span className="project-badge">{currentProject.badge}</span>
            </div>

            <div className="project-info-side">
              <div>
                <div className="project-meta">
                  {currentProject.stats.map((st, idx) => (
                    <div key={idx} className="project-stat-box">
                      <span className="project-stat-value">{st.value}</span>
                      <span className="project-stat-label">{st.label}</span>
                    </div>
                  ))}
                </div>

                <h3 className="project-title">{currentProject.title}</h3>
                <p className="project-body">{currentProject.description}</p>
              </div>

              <div className="project-nav-row">
                <span className="project-counter">
                  0{activeProjectIndex + 1} / 0{PROJECTS_DATA.length}
                </span>

                <div className="project-arrow-btns">
                  <button className="arrow-btn" onClick={handlePrevProject} aria-label="Previous project">
                    ←
                  </button>
                  <button className="arrow-btn" onClick={handleNextProject} aria-label="Next project">
                    →
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ----------------------------------------------------
         7. ARTICLES DIRECTORY (SPLIT SCREEN & CATEGORY PILL)
         ---------------------------------------------------- */}
      <section id="articles" className="articles-section">
        <div className="section-wrapper">
          <div className="scroll-reveal">
            <span className="section-tag">KNOWLEDGE BASE</span>
            <h2 className="section-heading-large">Articles & Agronomy Insights</h2>
          </div>

          <div className="articles-grid-split">
            {/* Vertical Filter Sidebar */}
            <div className="category-sidebar">
              {/* Active Sliding Pill Highlight (Desktop) */}
              {activeCategoryIndex >= 0 && (
                <div
                  className="category-active-pill"
                  style={{
                    transform: `translateY(${activeCategoryIndex * 54}px)`,
                  }}
                />
              )}

              {CATEGORIES.map((cat) => {
                const count = cat === 'All'
                  ? ARTICLES_DATA.length
                  : ARTICLES_DATA.filter((a) => a.category === cat).length;
                const isActive = selectedCategory === cat;

                return (
                  <button
                    key={cat}
                    className={`category-tab-btn ${isActive ? 'active' : ''}`}
                    onClick={() => setSelectedCategory(cat)}
                  >
                    <span>{cat}</span>
                    <span className="category-count">({count})</span>
                  </button>
                );
              })}
            </div>

            {/* Article Cards Feed */}
            <div className="articles-feed">
              {filteredArticles.map((article, idx) => (
                <article
                  key={article.id}
                  className="article-card stagger-child"
                  style={{ '--stagger-index': idx } as React.CSSProperties}
                >
                  <div className="article-media-box">
                    <img
                      src={article.image}
                      alt={article.title}
                      className="article-img"
                    />
                  </div>

                  <div className="article-content">
                    <div className="article-meta-row">
                      <span className="article-category-badge">{article.category}</span>
                      <span>•</span>
                      <span>{article.date}</span>
                      <span>•</span>
                      <span>{article.readTime}</span>
                    </div>

                    <h3 className="article-title">{article.title}</h3>
                    <p className="article-snippet">{article.snippet}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ----------------------------------------------------
         8. FOOTER & EMAIL CTA
         ---------------------------------------------------- */}
      <footer className="footer-wrapper">
        <div className="newsletter-card scroll-reveal">
          <img
            src="/images/hero_aerial_farm.png"
            alt="Newsletter background"
            className="newsletter-bg-img"
          />

          <div className="newsletter-content">
            <h2 className="newsletter-title">Join the Future of Eco-Tech Agriculture</h2>
            <p className="newsletter-subtitle">
              Subscribe to receive bi-weekly agronomy research, AI model updates, and sustainable farming innovations directly in your inbox.
            </p>

            {subscribedMsg ? (
              <div style={{ color: 'var(--accent-lime-light)', fontWeight: 600, fontSize: '1.05rem' }}>
                {subscribedMsg}
              </div>
            ) : (
              <form onSubmit={handleSubscribe} className="newsletter-form">
                <input
                  type="email"
                  placeholder="Enter your work email..."
                  required
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  className="newsletter-input"
                />
                <button type="submit" className="btn-pill btn-pill-accent">
                  Subscribe
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Multi-Column Sitemap */}
        <div className="sitemap-grid">
          <div className="sitemap-brand-col">
            <div className="nav-logo" style={{ color: '#FFFFFF' }}>
              <svg className="nav-logo-icon" viewBox="0 0 24 24">
                <path d="M12 2C6.48 2 2 6.48 2 12c0 5.52 4.48 10 10 10s10-4.48 10-10C22 6.48 17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/>
              </svg>
              <span>Harvest.</span>
            </div>
            <p className="sitemap-brand-text">
              Pioneering sustainable eco-tech farming with precision agronomy and multimodal AI diagnostics.
            </p>
          </div>

          <div>
            <h4 className="sitemap-col-title">NAVIGATION</h4>
            <ul className="sitemap-links">
              <li><a className="sitemap-link" onClick={() => scrollToSection('hero')}>Home</a></li>
              <li><a className="sitemap-link" onClick={() => scrollToSection('features')}>About us</a></li>
              <li><a className="sitemap-link" onClick={() => scrollToSection('services')}>Services</a></li>
              <li><a className="sitemap-link" onClick={() => scrollToSection('projects')}>Project</a></li>
              <li><a className="sitemap-link" onClick={() => scrollToSection('articles')}>Articles</a></li>
            </ul>
          </div>

          <div>
            <h4 className="sitemap-col-title">PLATFORM</h4>
            <ul className="sitemap-links">
              <li><a className="sitemap-link" onClick={onOpenApp}>Gemma 4 Vision AI</a></li>
              <li><a className="sitemap-link" onClick={onOpenApp}>VPD Monitor Engine</a></li>
              <li><a className="sitemap-link" onClick={onOpenApp}>Watering Recommendations</a></li>
              <li><a className="sitemap-link" onClick={onOpenApp}>Foliage Diagnosis</a></li>
            </ul>
          </div>

          <div>
            <h4 className="sitemap-col-title">CONTACT</h4>
            <ul className="sitemap-links">
              <li><span className="sitemap-link">contact@harvest-ecogrow.io</span></li>
              <li><span className="sitemap-link">+1 (800) 555-HARVEST</span></li>
              <li><span className="sitemap-link">San Francisco, CA & Zurich</span></li>
            </ul>
          </div>
        </div>

        {/* Giant Watermark */}
        <div className="footer-watermark">HARVEST.</div>
      </footer>
    </div>
  );
};
