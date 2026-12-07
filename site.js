'use strict';
const projects = {
  fraud: {
    title: 'Credit card fraud detection', type: 'Deep learning / 2025', metrics: [['≈0.96','ROC-AUC'],['≈0.92','Gini'],['227K+','transactions']],
    sections: [
      ['The question', 'Can a model learn the patterns of legitimate transactions well enough to spot an unusual payment?'],
      ['How I built it', 'I standardised transaction features and trained an unsupervised autoencoder for 100 epochs. The model reconstructs its inputs. A larger difference between an original transaction and its reconstruction gives that transaction a higher anomaly score.'],
      ['What I measured', 'The model achieved a ROC-AUC of about 0.96. This measures how well its scores rank fraudulent transactions above legitimate ones across possible alert thresholds.']
    ]
  },
  farm: {
    title: 'Predicting farmer income', type: 'Agricultural economics / 2025', metrics: [['0.7513','R²'],['48K+','farmer records'],['75:25','ensemble weights']],
    sections: [
      ['The question', 'How much of the variation in farmer income across India can demographic, agricultural, socioeconomic and geographic features explain?'],
      ['How I built it', 'I treated missing values, used Lasso for feature selection, and encoded high-cardinality district and village fields. I combined tuned XGBoost and LightGBM predictions in a 75:25 blend and packaged the fitted transformations alongside the models for inference.'],
      ['What I measured', 'The final ensemble improved R² from 0.7477 to 0.7513. The demo lets a visitor enter farmer characteristics and see a prediction.']
    ],
    demo: 'https://rahularya014.github.io/Farmer-income-Demo/'
  },
  offers: {
    title: 'Offer engagement forecasting', type: 'Amex Campus Challenge / 2025', metrics: [['≈0.82','AUC'],['78%','precision'],['400+','features']],
    sections: [
      ['The question', 'Which customers are likely to click an offer, given their recent activity and the characteristics of the offer?'],
      ['How I built it', 'I engineered behavioural, temporal and transaction features, including click momentum and adaptive time decay. I compared CatBoost, XGBoost and LightGBM, using stratified cross-validation, class weighting and oversampling to address class imbalance.'],
      ['What I measured', 'The model reached an AUC of about 0.82 and 78% precision. The submission earned All India Rank 422 in the American Express Campus Challenge.']
    ],
    demo: 'https://rahularya014.github.io/Predictive-Modeling-for-Customer-Engagement-with-Offers-using-AMEX-Data-/'
  },
  supply: {
    title: 'Supply chain analytics', type: 'AI automation / 2025', metrics: [['n8n','orchestration'],['PostgreSQL','data store'],['Gmail API','event source']],
    sections: [
      ['The question', 'How can incoming supply chain information flow from an email into a database that an analyst can query?'],
      ['How I built it', 'I connected the Gmail API to an event-driven n8n workflow using OAuth 2.0. The workflow processes incoming information and stores structured data in Supabase/PostgreSQL.'],
      ['What it produces', 'Quadratic AI generates SQL queries against the stored records to calculate KPIs and surface operational insights.']
    ]
  }
};
const menu = document.querySelector('#menu');
const nav = document.querySelector('#primary');
function setMenu(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
}
menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
document.addEventListener('click', e => { if (!e.target.closest('.nav') || e.target.closest('.nav a')) setMenu(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menu.focus(); } });
const filters = [...document.querySelectorAll('[data-filter]')];
const cards = [...document.querySelectorAll('.card')];
const grid = document.querySelector('.project-grid');
const canAnimate = () => document.documentElement.dataset.motion !== 'off'
  && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  && typeof Element.prototype.animate === 'function';
const easing = 'cubic-bezier(.22,.72,.18,1)';
let gridAnimation;
function filterProjects(filter) {
  if (filter.getAttribute('aria-pressed') === 'true') return;
  const oldPositions = new Map(cards.filter(card => !card.hidden).map(card => [card,card.getBoundingClientRect()]));
  const oldHeight = grid.getBoundingClientRect().height;
  gridAnimation?.cancel();
  cards.forEach(card => card.getAnimations?.().forEach(animation => animation.cancel()));
  filters.forEach(item => item.setAttribute('aria-pressed', String(item === filter)));
  const category = filter.dataset.filter;
  cards.forEach(card => { card.hidden = category !== 'all' && card.dataset.category !== category; });
  const shown = cards.filter(card => !card.hidden);
  document.querySelector('#filter-status').textContent = shown.length + (shown.length === 1 ? ' project shown.' : ' projects shown.');
  if (!canAnimate()) return;
  const newHeight = grid.getBoundingClientRect().height;
  const newPositions = shown.map(card => card.getBoundingClientRect());
  if (Math.abs(newHeight - oldHeight) > 1) {
    gridAnimation = grid.animate([{height:oldHeight+'px'},{height:newHeight+'px'}],{duration:380,easing});
  }
  shown.forEach((card,i) => {
    const old = oldPositions.get(card);
    const next = newPositions[i];
    const x = old ? old.left - next.left : 0;
    const y = old ? old.top - next.top : 12;
    // Keep a distant row within the filtering viewport during a large change.
    const offsetY = Math.max(-28,Math.min(28,y));
    card.animate([{opacity:old ? .9 : 0,transform:'translate('+x+'px,'+offsetY+'px)'},{opacity:1,transform:'none'}],
      {duration:360,delay:old ? 0 : i*26,easing,fill:'backwards'});
  });
}
filters.forEach(filter => filter.addEventListener('click', () => filterProjects(filter)));
if ('IntersectionObserver' in window) {
  const reveals = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      reveals.unobserve(entry.target);
      if (canAnimate()) entry.target.animate([
        {opacity:.66,transform:'translateY(12px)'},{opacity:1,transform:'none'}
      ],{duration:560,easing});
    }
  },{threshold:.08});
  document.querySelectorAll('.section-head,.timeline article,.about .section-intro,.about-text,.contact-inner').forEach(el => reveals.observe(el));
}
const dialog = document.querySelector('#case');
let opener;
function element(tag, value) {
  const el = document.createElement(tag);
  el.textContent = value;
  return el;
}
function showCase(button) {
  const key = button.dataset.project;
  const project = projects[key];
  opener = button;
  document.querySelector('#case-title').textContent = project.title;
  document.querySelector('#case-type').textContent = project.type;
  document.querySelector('#case-image').src = 'assets/' + key + '.webp';
  document.querySelector('#case-metrics').replaceChildren(...project.metrics.map(([value, caption]) => {
    const metric = document.createElement('div');
    metric.append(element('b', value), element('span', caption));
    return metric;
  }));
  document.querySelector('#case-details').replaceChildren(...project.sections.flatMap(([heading, body]) => [element('h3', heading), element('p', body)]));
  const links = document.querySelector('#case-links');
  links.replaceChildren();
  if (project.demo) {
    const link = element('a', 'Open live demo');
    link.href = project.demo;
    link.target = '_blank';
    link.rel = 'noopener';
    link.className = 'btn primary';
    links.append(link);
  }
  dialog.showModal();
  dialog.scrollTop = 0;
  document.body.classList.add('modal-open');
  document.querySelector('#close-case').focus({preventScroll:true});
}
document.querySelectorAll('.project-open').forEach(button => button.addEventListener('click', () => showCase(button)));
document.querySelector('#close-case').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
dialog.addEventListener('close', () => { document.body.classList.remove('modal-open'); opener?.focus({preventScroll:true}); });
const email = document.querySelector('#email');
document.querySelector('#copy-email').addEventListener('click', async () => {
  const status = document.querySelector('#copy-status');
  try {
    await navigator.clipboard.writeText(email.textContent);
    status.textContent = 'Email address copied.';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(email);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    status.textContent = 'Email address selected. Use your copy command.';
  }
});
