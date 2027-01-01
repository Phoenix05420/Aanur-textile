import React, { useState } from 'react';
import { store } from '../data.js';
import { Icon } from '../components/common/Icon.jsx';
import { SectionTitle } from '../components/SectionTitle.jsx';

const JOURNEY_STAGES = [
  {
    id: 'beginning',
    step: '01',
    marker: '2013',
    label: '2013 – The Beginning',
    title: 'Started with stitched garments',
    summary:
      'Aanur Textile began in 2013 in Nathakadaiyur, Kangayam, Tiruppur, Tamil Nadu, manufacturing stitched garments such as shorts, trousers and pants.',
    highlight: 'Shorts, trousers and pants',
    icon: 'tag',
  },
  {
    id: 'direction',
    step: '02',
    marker: 'Transition',
    label: 'A New Direction',
    title: 'Moving into home textiles',
    summary:
      'Over time, the business moved into home textile manufacturing and gradually shifted its focus toward making bedsheets for everyday use.',
    highlight: 'Home textiles & bedsheet manufacturing',
    icon: 'refresh',
  },
  {
    id: 'today',
    step: '03',
    marker: 'Today',
    label: 'Today',
    title: 'Focused on bedsheets, quality and comfort',
    summary:
      'Today, Aanur Textile specialises in bedsheet manufacturing, backed by around 13 years of experience and a team of more than 20 employees who care about quality and customer comfort.',
    highlight: 'Quality, comfort & customer satisfaction',
    icon: 'star',
  },
];

const STATS = [
  { value: `${store.yearsExperience}+`, label: 'Years of Experience', note: `In manufacturing since ${store.established}` },
  { value: store.artisans, label: 'Employees', note: 'Working together in Nathakadaiyur' },
  { value: '5', label: 'Bedsheet Designs', note: 'With 3 colour choices each' },
  { value: '15', label: 'Combinations', note: 'Total design & colour options' },
];

const COMMITMENTS = [
  {
    icon: 'shield',
    title: 'Quality products',
    copy: 'We focus on making reliable bedsheets with good materials and careful checking so customers receive dependable quality.',
  },
  {
    icon: 'leaf',
    title: 'Customer comfort',
    copy: 'Every bedsheet is made with everyday comfort in mind, helping make your home feel relaxed and welcoming.',
  },
  {
    icon: 'star',
    title: 'Customer satisfaction',
    copy: 'Happy customers matter to us. We work hard to offer bedsheets that look good, feel comfortable and meet your needs.',
  },
  {
    icon: 'heart',
    title: 'Long-term customer relationships',
    copy: 'We believe honest work and friendly service help us build trust and lasting relationships with our customers.',
  },
];

export function AboutPage({ navigate }) {
  const [activeStage, setActiveStage] = useState(0);
  const currentStage = JOURNEY_STAGES[activeStage];

  const handleStageKeyDown = (event, index) => {
    let nextIndex = index;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextIndex = (index + 1) % JOURNEY_STAGES.length;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextIndex = (index - 1 + JOURNEY_STAGES.length) % JOURNEY_STAGES.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = JOURNEY_STAGES.length - 1;
    } else {
      return;
    }
    event.preventDefault();
    setActiveStage(nextIndex);
  };

  return (
    <div className="about-page">
      {/* 1. Opening Hero */}
      <section className="about-hero">
        <span className="eyebrow">AANUR TEXTILE · EST. {store.established} · NATHAKADAIYUR</span>
        <h1>
          Our story,
          <br />
          <em>built with care.</em>
        </h1>
        <p>
          A textile business started in 2013 in Nathakadaiyur, Kangayam, Tiruppur, Tamil Nadu, now focused on making
          comfortable bedsheets for everyday homes.
        </p>
        <div className="about-hero-meta" aria-label="Company overview">
          <span>Founded by {store.founder}</span>
          <span className="about-meta-dot" aria-hidden="true">·</span>
          <span>Started in {store.established}</span>
          <span className="about-meta-dot" aria-hidden="true">·</span>
          <span>{store.yearsExperience}+ Years Experience</span>
        </div>
      </section>

      {/* Real Bedsheet Product Showcase */}
      <figure className="about-photo reveal">
        <img
          src="/products/red-check-bedding.jpg"
          alt="Red and cream checked bedsheet from the Aanur Textile range"
        />
        <figcaption>Our bedsheet range · Available in cotton and polyester materials</figcaption>
      </figure>

      {/* 2. Business Statistics */}
      <section className="about-stats reveal" aria-label="Aanur Textile at a glance">
        {STATS.map((stat) => (
          <div className="about-stat-item" key={stat.label}>
            <strong className="about-stat-value">{stat.value}</strong>
            <span className="about-stat-label">{stat.label}</span>
            <small className="about-stat-note">{stat.note}</small>
          </div>
        ))}
      </section>

      {/* 3. Our Story */}
      <section className="about-story reveal" aria-labelledby="our-story-heading">
        <div className="about-story-aside">
          <span className="eyebrow">OUR STORY</span>
          <h2 id="our-story-heading">
            From garments
            <br />
            to <em>bedsheets.</em>
          </h2>
          <div className="about-founder-card">
            <span className="about-founder-label">FOUNDER</span>
            <strong>{store.founder}</strong>
            <span>Nathakadaiyur, Kangayam</span>
            <span>Tiruppur, Tamil Nadu</span>
          </div>
        </div>
        <div className="about-story-body">
          <p className="about-lead">
            Aanur Textile was started in {store.established} by {store.founder} in Nathakadaiyur, Kangayam, Tiruppur,
            Tamil Nadu.
          </p>
          <p>
            In the beginning, the business manufactured stitched garments such as shorts, trousers and pants. That
            early experience taught the team the value of careful work, steady production and keeping customers happy.
          </p>
          <p>
            Over time, the business moved into home textile manufacturing and began focusing on bedsheets. Step by step,
            the team built its work around creating practical, comfortable bedsheets for daily use.
          </p>
          <p>
            Today, Aanur Textile specialises in bedsheet manufacturing, with around {store.yearsExperience} years of
            industry experience and a team of more than 20 employees. We continue to focus on making quality bedsheets
            that bring comfort and satisfaction to our customers.
          </p>
        </div>
      </section>

      {/* 4. Interactive Three-Stage Journey Timeline */}
      <section className="about-journey reveal" aria-labelledby="our-journey-heading">
        <div className="about-journey-head">
          <span className="eyebrow">OUR JOURNEY</span>
          <h2 id="our-journey-heading">
            How our business <em>grew.</em>
          </h2>
          <p>Select each stage below to follow our journey from garment stitching to bedsheet manufacturing.</p>
        </div>

        <div className="about-timeline">
          <div className="about-timeline-track" aria-hidden="true">
            <span
              className="about-timeline-progress"
              style={{ width: `${(activeStage / (JOURNEY_STAGES.length - 1)) * 100}%` }}
            />
          </div>

          <div className="about-timeline-tabs" role="tablist" aria-label="Aanur Textile journey stages">
            {JOURNEY_STAGES.map((stage, index) => {
              const isSelected = index === activeStage;
              const isReached = index <= activeStage;
              return (
                <button
                  key={stage.id}
                  type="button"
                  id={`journey-tab-${stage.id}`}
                  role="tab"
                  aria-selected={isSelected}
                  aria-controls={`journey-panel-${stage.id}`}
                  tabIndex={isSelected ? 0 : -1}
                  className={`about-timeline-tab ${isSelected ? 'is-active' : ''} ${isReached ? 'is-reached' : ''}`}
                  onClick={() => setActiveStage(index)}
                  onKeyDown={(event) => handleStageKeyDown(event, index)}
                >
                  <span className="about-timeline-dot" aria-hidden="true" />
                  <span className="about-timeline-marker">{stage.marker}</span>
                  <strong>{stage.label}</strong>
                </button>
              );
            })}
          </div>
        </div>

        <div
          id={`journey-panel-${currentStage.id}`}
          role="tabpanel"
          aria-labelledby={`journey-tab-${currentStage.id}`}
          className="about-timeline-panel"
          key={currentStage.id}
        >
          <div className="about-panel-meta">
            <span className="about-panel-step">STAGE {currentStage.step} OF 0{JOURNEY_STAGES.length}</span>
            <span className="about-panel-icon" aria-hidden="true">
              <Icon name={currentStage.icon} size={20} />
            </span>
          </div>
          <div className="about-panel-copy">
            <h3>{currentStage.title}</h3>
            <p>{currentStage.summary}</p>
            <div className="about-panel-focus">
              <span>Main focus:</span>
              <strong>{currentStage.highlight}</strong>
            </div>
          </div>
          <div className="about-panel-nav">
            <button
              type="button"
              className="about-step-btn"
              onClick={() => setActiveStage((activeStage - 1 + JOURNEY_STAGES.length) % JOURNEY_STAGES.length)}
              aria-label="Previous journey stage"
            >
              <Icon name="arrow" size={15} style={{ transform: 'rotate(180deg)' }} />
              <span>Previous</span>
            </button>
            <button
              type="button"
              className="about-step-btn"
              onClick={() => setActiveStage((activeStage + 1) % JOURNEY_STAGES.length)}
              aria-label="Next journey stage"
            >
              <span>Next stage</span>
              <Icon name="arrow" size={15} />
            </button>
          </div>
        </div>
      </section>

      {/* 5. Our Products */}
      <section className="about-products section-wrap reveal" aria-label="Our products">
        <SectionTitle
          eyebrow="OUR PRODUCTS"
          title="Simple choices, made well."
          copy="Our bedsheet collection offers clear design and colour options in comfortable materials."
          link={{ label: 'Browse the Collection', to: '/shop' }}
          navigate={navigate}
        />

        <div className="about-products-grid">
          <div className="about-range-card">
            <div className="about-range-formula" aria-label="5 bedsheet designs times 3 colour variations equals 15 total combinations">
              <div className="about-range-part">
                <strong>5</strong>
                <span>Bedsheet designs</span>
              </div>
              <span className="about-range-op" aria-hidden="true">×</span>
              <div className="about-range-part">
                <strong>3</strong>
                <span>Colour variations each</span>
              </div>
              <span className="about-range-op" aria-hidden="true">=</span>
              <div className="about-range-part is-total">
                <strong>15</strong>
                <span>Total combinations</span>
              </div>
            </div>
            <p>
              We focus on 5 bedsheet designs, with 3 colour variations for each design — giving customers 15 total
              design and colour combinations to choose from.
            </p>
          </div>

          <div className="about-materials-card">
            <span className="eyebrow">MATERIALS WE USE</span>
            <h3>Cotton and polyester</h3>
            <p>
              Our bedsheets are made using cotton and polyester materials, chosen to balance everyday comfort, easy
              care and regular use.
            </p>
            <div className="about-material-tags">
              <span>
                <Icon name="check" size={14} /> Cotton
              </span>
              <span>
                <Icon name="check" size={14} /> Polyester
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Our Commitment */}
      <section className="about-values reveal" aria-labelledby="our-commitment-heading">
        <div className="about-values-head">
          <span className="eyebrow">OUR COMMITMENT</span>
          <h2 id="our-commitment-heading">
            What matters most <em>to us.</em>
          </h2>
        </div>
        <div className="about-values-grid">
          {COMMITMENTS.map((item) => (
            <article key={item.title}>
              <span className="about-value-icon" aria-hidden="true">
                <Icon name={item.icon} size={20} />
              </span>
              <h3>{item.title}</h3>
              <p>{item.copy}</p>
            </article>
          ))}
        </div>
      </section>

      {/* 7. Closing Section */}
      <section className="about-closing reveal" aria-labelledby="about-closing-heading">
        <div className="about-closing-copy">
          <span className="eyebrow">THANK YOU FOR READING</span>
          <h2 id="about-closing-heading">
            Comfortable bedsheets,
            <br />
            <em>made with honest care.</em>
          </h2>
          <p>
            Thank you for getting to know Aanur Textile. Take a look at our bedsheet collection, or get in touch with
            us if you have any questions about our products.
          </p>
          <div className="about-closing-actions">
            <button type="button" className="button about-btn-light" onClick={() => navigate('/shop')}>
              Browse the Collection <Icon name="arrow" size={16} />
            </button>
            <button type="button" className="button about-btn-ghost" onClick={() => navigate('/contact')}>
              Contact Us
            </button>
          </div>
        </div>
        <span className="about-closing-mark" aria-hidden="true">
          since
          <br />
          {store.established}
        </span>
      </section>
    </div>
  );
}

export default AboutPage;
