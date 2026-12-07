import type { Settings } from '@/lib/site-types'

/**
 * Starting values for a new database. After the first run, edit these in the admin
 * dashboard (Site Settings) instead of here.
 */
export const defaultSettings: Settings = {
  siteTitle: 'kunalgupta25.me',
  legalName: 'Kunal Gupta',
  paymentDetails: '',
  themeDefault: 'Light',
  email: 'kunal@kunalgupta25.me',
  role: 'AI & Full-Stack Developer',
  location: 'Vadodara, Gujarat, India',
  availability: 'Internship – Full-time from 2027',
  educationLine: 'B.Tech CSE, Parul University (2023 – 2027)',
  heroSubtitle: 'I build websites, AI applications, and automations for businesses and teams.',
  positioning:
    'I turn ideas into working software — websites, AI products, and automations that save real hours every week.',
  aboutStory:
    "I'm a computer science undergraduate at Parul University, graduating in 2027, with a keen interest in AI, web development, and practical automation. I build hands-on projects to learn by doing — RAG agents, web apps, automation workflows and browser extensions. Whether it's a business website, an AI product grounded in real data, or an automation that saves a team hours every week, I care about outcomes.",
  recruiterSummary:
    'A computer science undergraduate at Parul University (graduating 2027) who builds websites, AI applications, RAG agents and automations — end to end, from database schema to deployed product.',
  linkedin: 'https://www.linkedin.com/in/kunalgupta25',
  github: 'https://github.com/KunalGupta25',
  twitter: 'https://x.com/Kunal_Gupta25',
  kofi: 'https://ko-fi.com/lazyhuman',
  cvUrl: '',
  skills: [
    'Python', 'TypeScript', 'JavaScript', 'React', 'Next.js', 'Node.js', 'Express', 'FastAPI', 'Flask',
    'Tailwind CSS', 'RAG', 'MCP', 'LLM APIs', 'Hugging Face', 'ChromaDB', 'Neo4j', 'MongoDB', 'MySQL',
    'SQL', 'REST APIs', 'OAuth', 'JWT', 'Docker', 'Cloudflare Workers', 'AWS (Cloud Foundations)',
    'Vercel', 'n8n', 'Git',
  ],
  certifications: [
    'Claude Code in Action — Anthropic (2026)',
    'Building RAG Agents with LLMs — NVIDIA (2025)',
    'Artificial Intelligence Fundamentals — IBM SkillsBuild (2025)',
    'AWS Academy Cloud Foundations — Amazon Web Services (2025)',
    'Fundamentals of AI Agents — Hugging Face (2025)',
    'Fundamentals of LLMs — Hugging Face (2025)',
    'AI Infrastructure and Operations Fundamentals — Coursera (2025)',
    'Mastering MySQL — Udemy (2024)',
  ],
  languages: ['English', 'Hindi'],
  education: [
    {
      title: 'B.Tech, Computer Science and Engineering',
      institution: 'Parul University',
      period: '2023 – 2027',
      detail: 'Undergraduate degree, graduating in 2027.',
    },
  ],
  experience: [
    {
      title: 'Career Development Coordinator',
      organisation: 'Parul Institute of Technology',
      period: 'Jul 2024 – Feb 2025',
      summary:
        'Contributed to technical and content teams for Fun Fest 2024 (2,000+ participants), managed registration data for 2,000+ records in Google Sheets and Excel, and led the technical team for Mic Master 2025 (500+ participants).',
    },
  ],
}
