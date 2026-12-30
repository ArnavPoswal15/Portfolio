import type { SiteConfig } from './types';

export const site: SiteConfig = {
  name: 'Arnav Poswal',
  url: 'https://arnavposwal.com/',
  ogImage: {
    path: 'og.png',
    alt: 'Arnav Poswal: Thoughtful software. Obsessively crafted.',
    width: 1200,
    height: 630,
  },
  homeTitle: 'Arnav Poswal – Software engineer',
  titleTemplate: (page) => `${page} – Arnav Poswal`,
  metaDescription:
    'Portfolio of Arnav Poswal, a software engineer building backend systems and production AI.',
  nav: [
    { label: 'Work', href: '#work' },
    { label: 'Experience', href: '#experience' },
    { label: 'About', href: '#about' },
    { label: 'Contact', href: '#contact' },
  ],
  hero: {
    memoji: {
      src: 'home/memoji-wave.webp',
      alt: 'Memoji of Arnav waving',
      width: 1012,
      height: 1280,
    },
    lines: ['Thoughtful software.', 'Obsessively crafted.'],
    sub: 'I’m Arnav, a software engineer. I build backend platforms and put AI features into production.',
    ctaPrimary: { label: 'See my work', href: '#work' },
    ctaSecondary: { label: 'Get in touch', href: '#contact' },
  },
  workSection: {
    heading: 'Selected work.',
    lead: 'Four projects, from a distributed order platform to computer vision.',
  },
  experience: {
    heading: 'Experience.',
    headline: 'Software developer since March 2025.',
    figures: [
      { value: '20 GB', caption: 'of logs a day through the ELK pipeline I built' },
      { value: '18', caption: 'services feeding that pipeline' },
      { value: '70%', caption: 'fewer manual uploads' },
    ],
    body: 'Most of my week is backend work—REST APIs and the services behind them—on a vehicle-management platform and a pet-health product. I ship RAG and agent features there too when the product needs them. With one teammate, I moved company CI from Jenkins to GitHub Actions.',
  },
  about: {
    heading: 'About.',
    lead: 'Outside work, I’m usually building something on my Mac or learning about AI and distributed systems.',
    skills: [
      [
        { name: 'Java', icon: 'java' },
        { name: 'Spring Boot', icon: 'spring-boot' },
        { name: 'Kafka', icon: 'kafka' },
        { name: 'PostgreSQL', icon: 'postgresql' },
        { name: 'TypeScript', icon: 'typescript' },
        { name: 'Python', icon: 'python' },
        { name: 'Redis', icon: 'redis' },
        { name: 'Node.js', icon: 'nodejs' },
        { name: 'SQL', icon: 'sql' },
      ],
      [
        { name: 'React', icon: 'react' },
        { name: 'Docker', icon: 'docker' },
        { name: 'Grafana', icon: 'grafana' },
        { name: 'Anthropic', icon: 'anthropic' },
        { name: 'RAG', icon: 'rag' },
        { name: 'Next.js', icon: 'nextjs' },
        { name: 'FastAPI', icon: 'fastapi' },
        { name: 'LlamaIndex', icon: 'llamaindex' },
        { name: 'Firebase', icon: 'firebase' },
        { name: 'OpenAI', icon: 'openai' },
      ],
      [
        { name: 'Terminal', icon: 'terminal' },
        { name: 'ELK', icon: 'elk' },
        { name: 'LangGraph', icon: 'langgraph' },
        { name: 'GitHub', icon: 'github' },
        { name: 'AWS', icon: 'aws' },
        { name: 'RL environments', icon: 'rl-environments' },
        { name: 'LangChain', icon: 'langchain' },
        { name: 'Tailwind CSS', icon: 'tailwind-css' },
        { name: 'Hugging Face', icon: 'hugging-face' },
        { name: 'GitHub Actions', icon: 'github-actions' },
      ],
    ],
    facts: [
      {
        term: 'Education',
        title: 'B.Tech, Computer Science',
        body: 'SRM University, Chennai · 2021–2025 · 8.33 CGPA',
      },
      {
        term: 'Community',
        title: 'SRM Tech Club',
        body: 'Organized the club’s AI workshop and mentored students through project work—more than 50 peers over the year.',
      },
    ],
  },
  contact: {
    heading: 'Let’s talk.',
    sub: 'Open to conversations about backend and AI engineering.',
    email: 'poswalarnav37@gmail.com',
    copyLabel: 'Copy',
    memoji: {
      src: 'home/memoji-smile.webp',
      alt: 'Memoji of Arnav smiling',
      width: 708,
      height: 984,
    },
    resume: {
      label: 'Resume',
      href: 'Arnav_CV.pdf',
      download: 'Arnav_Poswal_Resume.pdf',
    },
    socials: [
      { label: 'GitHub', href: 'https://github.com/ArnavPoswal15' },
      { label: 'LinkedIn', href: 'https://www.linkedin.com/in/arnavposwal/' },
    ],
  },
  footer: {
    copyright: '© 2026 Arnav Poswal',
    tagline: 'Designed and built by hand.',
  },
  clarityProjectId: 'z89s67wejb',
  // Public token from Cloudflare > Web Analytics. Empty means no script.
  cloudflareAnalyticsToken: '',
};
