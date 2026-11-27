import { useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  GraduationCap,
  Layers,
  Menu,
  Moon,
  Sun,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import type { User } from '../types/models';
import { api } from '../lib/api';

interface LandingPageProps {
  currentUser: User | null;
  publicStats: {
    activeStudents: number;
    partnerBusinesses: number;
    projectsCompletedOrActive: number;
    workshopsScheduled?: number;
  };
  testimonials: {
    id: string;
    businessName: string;
    testimonial: string;
    usefulness: number;
    onTime: boolean;
  }[];
  darkMode?: boolean;
  onToggleTheme?: () => void;
  onNavigate: (path: string) => void;
}

const STAKEHOLDERS = [
  {
    id: 'students',
    title: 'Students',
    description:
      'Gain verified industry experience through paid 1–4 week consulting projects, skill readiness scoring, and mentorship from corporate leaders.',
    image: '/src/assets/images/stakeholder_students_1795673848287.jpg',
    alt: 'University students collaborating on business analytics and financial dashboards in a modern workspace',
    cta: 'Explore Student Portal',
    route: '/auth?role=student',
    Icon: GraduationCap,
  },
  {
    id: 'recruiters',
    title: 'Corporate Recruiters',
    description:
      'Discover vetted academic talent, evaluate real deliverables via structured Project Charters, and build early recruitment pipelines across Selaqui and Dehradun.',
    image: '/src/assets/images/stakeholder_recruiters_1795673847672.jpg',
    alt: 'Corporate recruiter interviewing and mentoring a graduating business student in an executive meeting room',
    cta: 'Explore Recruiter Portal',
    route: '/auth?role=business',
    Icon: Briefcase,
  },
  {
    id: 'universities',
    title: 'Universities',
    description:
      'Track placement readiness, measure 30-day pilot economics, govern team matching manually, and showcase measurable industry outcomes.',
    image: '/src/assets/images/stakeholder_universities_1795673848895.jpg',
    alt: 'University student presenting project findings to corporate executives and university leadership',
    cta: 'Explore Admin Portal',
    route: '/auth',
    Icon: Building2,
  },
  {
    id: 'faculty',
    title: 'Faculty',
    description:
      'Co-design industry workshops, oversee applied research collaborations, guide student Team Leads, and bridge classroom theory with enterprise practice.',
    image: '/src/assets/images/stakeholder_faculty_1795673848617.jpg',
    alt: 'University faculty professor guiding students during an executive workshop in an innovation lab',
    cta: 'Explore Faculty Portal',
    route: '/auth?role=faculty',
    Icon: BookOpen,
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Connect',
    body: 'Students, faculty mentors, and industry partners join one verified ecosystem with role-specific portals.',
    Icon: Users,
  },
  {
    step: '02',
    title: 'Discover',
    body: 'Businesses scope real operational challenges while recruiters browse skill-scored student talent profiles.',
    Icon: Compass,
  },
  {
    step: '03',
    title: 'Collaborate',
    body: 'Coordinators match 1–4 student teams, lock milestones in a written Project Charter, and track deliverables.',
    Icon: Layers,
  },
  {
    step: '04',
    title: 'Grow',
    body: 'Students build verified portfolios and earn payouts while enterprises convert pilots into long-term talent hires.',
    Icon: TrendingUp,
  },
];

const OPPORTUNITY_PILLARS = [
  {
    title: 'Applied Projects & Internships',
    detail: '1–4 week fixed-scope engagements across Market Research, Finance, Analytics, Power BI, and Operations.',
    metric: '₹4,500 – ₹7,000 typical pilot',
    Icon: Briefcase,
  },
  {
    title: 'Executive Mentorship',
    detail: 'Direct feedback loops with Selaqui SME founders, corporate functional heads, and DGU faculty advisors.',
    metric: '1-on-1 Charter Reviews',
    Icon: Award,
  },
  {
    title: 'Industry Workshops',
    detail: 'Hands-on labs, guest lectures, and procurement/analytics clinics co-hosted by industry practitioners.',
    metric: 'Live Campus & Lab Sessions',
    Icon: BookOpen,
  },
  {
    title: 'Targeted Recruitment',
    detail: 'Shortlist high-performing student Team Leads based on real project deliverables rather than resumes alone.',
    metric: 'Verified Output Portfolios',
    Icon: Users,
  },
];

const EXAMPLE_PROJECTS = [
  {
    code: '01',
    title: 'Market & Competitor Study',
    scope: 'Map 20–30 local buyers or benchmark 5–8 competitors across Selaqui & Dehradun with pricing tiers.',
    timeline: '2 weeks · ₹4,500–₹6,000',
  },
  {
    code: '02',
    title: 'Excel & Power BI Dashboards',
    scope: 'Clean monthly distributor Excel sheets into automated margin, SKU velocity, and slow-mover alerts.',
    timeline: '2 weeks · ₹5,000–₹7,000',
  },
  {
    code: '03',
    title: 'Customer Surveys & Insights',
    scope: 'Run 50–100 structured retail or B2B buyer interviews to test pricing, packaging, or repeat buying.',
    timeline: '2–3 weeks · ₹4,000–₹5,500',
  },
  {
    code: '04',
    title: 'Financial & Cost Analysis',
    scope: 'Analyze raw-material scrap variance, working-capital cycles, or SKU-level contribution margins.',
    timeline: '2 weeks · ₹5,000–₹6,500',
  },
  {
    code: '05',
    title: 'Sales Pipeline & Territory Review',
    scope: 'Audit stockist coverage, secondary sales drop-offs, and dealer onboarding conversion.',
    timeline: '1–2 weeks · ₹4,000–₹5,000',
  },
  {
    code: '06',
    title: 'Digital Marketing & WhatsApp Playbooks',
    scope: 'Build a practical 30-day catalog, Google Business, and local B2B/D2C outreach calendar.',
    timeline: '2 weeks · ₹3,500–₹5,000',
  },
];

const FAQS = [
  {
    q: 'What kind of work can student teams take on?',
    a: 'Structured, non-regulated short-term business work: market research, customer surveys, competitor analysis, sales analysis, financial/cost analysis using business-provided data, digital marketing plans, Excel/Power BI dashboards, and process analysis.',
  },
  {
    q: 'How are students matched to an industry problem?',
    a: 'Matching is reviewed manually by the IndustryBridge coordinator—never left to an unvetted algorithmic feed. We verify skill overlap, availability, and select a 1–4 student team with a designated Team Lead before sharing a written Project Charter.',
  },
  {
    q: 'When do businesses commit or pay?',
    a: 'Nothing starts until the business reviews and clicks "Approve Charter" covering exact scope, exclusions, milestones, deliverables, and total INR fee. Pilot settlements are recorded cleanly with a payment reference number.',
  },
  {
    q: 'How is proprietary business data kept confidential?',
    a: 'Every project intake includes confidentiality notes. Businesses can share anonymized customer/stockist IDs, and every Project Charter binds the assigned student team to strict confidentiality.',
  },
  {
    q: 'Who can join IndustryBridge?',
    a: 'Students can sign in with any valid Google account or email address, corporate partners can onboard to post briefs and discover talent, and faculty members can apply for verified academic collaboration access.',
  },
];

export function LandingPage({
  currentUser,
  publicStats,
  testimonials,
  darkMode = false,
  onToggleTheme,
  onNavigate,
}: LandingPageProps) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [bookingForm, setBookingForm] = useState({
    businessName: '',
    contactName: '',
    phone: '',
    email: '',
    preferredSlot: 'Weekday Morning (10:30 AM – 1:00 PM)',
    topic: '',
  });
  const [bookingStatus, setBookingStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [bookingError, setBookingError] = useState('');

  const dashboardRoute = currentUser
    ? currentUser.role === 'admin'
      ? '/admin'
      : currentUser.role === 'business'
      ? '/business'
      : currentUser.role === 'faculty'
      ? '/faculty'
      : '/student'
    : '/auth';

  async function handleBookSubmit(e: FormEvent) {
    e.preventDefault();
    setBookingStatus('submitting');
    setBookingError('');
    try {
      await api.bookDiscoveryCall(bookingForm);
      setBookingStatus('success');
      setBookingForm({
        businessName: '',
        contactName: '',
        phone: '',
        email: '',
        preferredSlot: 'Weekday Morning (10:30 AM – 1:00 PM)',
        topic: '',
      });
    } catch (err) {
      setBookingStatus('error');
      setBookingError(err instanceof Error ? err.message : 'Unable to submit booking.');
    }
  }

  return (
    <div className="min-h-screen bg-[#F5F8FC] text-[#1E293B] dark:bg-[#0B1623] dark:text-slate-100">
      {/* Top Bar Contract: 3 clean zones separated by gap-8 */}
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-[#10243A]/95 backdrop-blur border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-[#10243A] dark:text-white whitespace-nowrap shrink-0"
          >
            <span className="w-8 h-8 rounded-lg bg-[#10243A] dark:bg-[#2563EB] text-white flex items-center justify-center text-xs font-extrabold tracking-wider">
              IB
            </span>
            <span>DGU IndustryBridge</span>
          </a>

          <nav
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300"
            aria-label="Primary"
          >
            <a href="#about" className="hover:text-[#2563EB] dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              About
            </a>
            <a href="#stakeholders" className="hover:text-[#2563EB] dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              Ecosystem
            </a>
            <a href="#opportunities" className="hover:text-[#2563EB] dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              Opportunities
            </a>
            <a href="#faq" className="hover:text-[#2563EB] dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate(dashboardRoute)}
              className="hidden md:inline-flex px-3.5 py-2 text-sm font-semibold text-[#10243A] dark:text-slate-200 hover:text-[#2563EB] dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              {currentUser ? 'Open Portal' : 'Sign In'}
            </button>
            <button
              type="button"
              onClick={() =>
                onNavigate(currentUser?.role === 'business' ? '/business' : '/auth?role=business&intent=post')
              }
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 shadow-sm"
            >
              <span>Partner With Us</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileNavOpen(!mobileNavOpen)}
              className="md:hidden p-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Toggle navigation menu"
            >
              {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileNavOpen && (
          <div className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] px-4 py-4 space-y-3">
            <a href="#about" onClick={() => setMobileNavOpen(false)} className="block text-sm font-medium py-1.5">
              About
            </a>
            <a href="#stakeholders" onClick={() => setMobileNavOpen(false)} className="block text-sm font-medium py-1.5">
              Ecosystem
            </a>
            <a href="#opportunities" onClick={() => setMobileNavOpen(false)} className="block text-sm font-medium py-1.5">
              Opportunities
            </a>
            <a href="#faq" onClick={() => setMobileNavOpen(false)} className="block text-sm font-medium py-1.5">
              FAQ
            </a>
            <div className="pt-2 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  setMobileNavOpen(false);
                  onNavigate(dashboardRoute);
                }}
                className="w-full px-4 py-2.5 text-sm font-semibold text-[#10243A] dark:text-white border border-slate-300 dark:border-slate-700 rounded-lg"
              >
                {currentUser ? 'Open Portal' : 'Sign In'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileNavOpen(false);
                  onNavigate('/auth?role=business&intent=post');
                }}
                className="w-full px-4 py-2.5 text-sm font-semibold text-white bg-[#2563EB] rounded-lg"
              >
                Partner With Us
              </button>
            </div>
          </div>
        )}
      </header>

      {/* A. Hero Section */}
      <section
        id="top"
        className="relative overflow-hidden bg-gradient-to-br from-[#10243A] via-[#132E4B] to-[#0D3B4C] text-white"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-6"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5EEAD4] mb-4">
              Bridging Education with Industry
            </p>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-[1.1] [text-wrap:balance]">
              Where Academic Potential Meets Industry Opportunity.
            </h1>
            <p className="mt-5 text-base sm:text-lg text-slate-200 leading-relaxed max-w-xl">
              Empowering students, connecting universities and helping businesses discover the talent of tomorrow.
            </p>
            <p className="mt-3 text-sm text-slate-300 leading-relaxed max-w-xl">
              Connecting academic talent, industry opportunities and future-ready careers through one collaborative ecosystem.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={() =>
                  onNavigate(currentUser ? dashboardRoute : '/auth?role=student')
                }
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-blue-500 transition-colors shadow-lg shadow-blue-950/30 whitespace-nowrap"
              >
                <span>Explore Opportunities</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() =>
                  onNavigate(currentUser?.role === 'business' ? '/business' : '/auth?role=business&intent=post')
                }
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-white/10 border border-white/25 rounded-lg hover:bg-white/20 transition-colors whitespace-nowrap"
              >
                <span>Partner With Us</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setBookingStatus('idle');
                  setBookingOpen(true);
                }}
                className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-[#5EEAD4] hover:text-white underline underline-offset-4 whitespace-nowrap"
              >
                <Calendar className="w-4 h-4" aria-hidden="true" />
                <span>Book 15-min discussion</span>
              </button>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="lg:col-span-6"
          >
            <div className="relative rounded-2xl overflow-hidden shadow-2xl border border-white/15 bg-[#10243A]">
              <img
                src="/src/assets/images/hero_industrybridge_1795673848025.jpg"
                alt="University students collaborating with corporate professionals in a modern innovation workspace"
                referrerPolicy="no-referrer"
                className="w-full aspect-[16/10] object-cover"
              />
              <div className="bg-[#10243A]/95 border-t border-white/10 px-6 py-4 grid grid-cols-3 gap-4 text-center">
                <div>
                  <p className="text-xl sm:text-2xl font-bold font-mono text-white tabular-nums">
                    {publicStats.partnerBusinesses}+
                  </p>
                  <p className="text-[11px] text-slate-300 mt-0.5">Industry Partners</p>
                </div>
                <div className="border-x border-white/10">
                  <p className="text-xl sm:text-2xl font-bold font-mono text-[#5EEAD4] tabular-nums">
                    {publicStats.activeStudents}+
                  </p>
                  <p className="text-[11px] text-slate-300 mt-0.5">Active Student Talent</p>
                </div>
                <div>
                  <p className="text-xl sm:text-2xl font-bold font-mono text-white tabular-nums">
                    {publicStats.projectsCompletedOrActive}
                  </p>
                  <p className="text-[11px] text-slate-300 mt-0.5">Structured Pilots</p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* B. About IndustryBridge */}
      <section id="about" className="bg-white dark:bg-[#0F1E32] border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#0F9D92]">
              About DGU IndustryBridge
            </p>
            <h2 className="mt-2 text-2xl sm:text-4xl font-bold tracking-tight text-[#10243A] dark:text-white [text-wrap:balance]">
              One Unified Ecosystem for Academic Talent &amp; Industry Execution
            </h2>
            <p className="mt-4 text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              DGU IndustryBridge transforms traditional campus-to-corporate engagement into structured,
              outcome-driven collaboration. Instead of unvetted resumes or fragmented internships,
              businesses submit real operational challenges, faculty guide methodology, and vetted student
              teams deliver measurable outcomes under written Project Charters.
            </p>
            <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-5 border-t border-slate-200 dark:border-slate-800 pt-6">
              <div>
                <p className="text-sm font-bold text-[#10243A] dark:text-white">Written Charters</p>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                  Clear scope, milestones, deliverables, and transparent INR fees before work begins.
                </p>
              </div>
              <div>
                <p className="text-sm font-bold text-[#10243A] dark:text-white">Curated Matching</p>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                  Coordinators assemble 1–4 member squads with an accountable Team Lead.
                </p>
              </div>
              <div>
                <p className="text-sm font-bold text-[#10243A] dark:text-white">Verified Outcomes</p>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                  Deliverable reviews, NPS scoring, and direct recruiter visibility for top talent.
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#F5F8FC] dark:bg-[#10243A] border border-slate-200 dark:border-slate-700 rounded-2xl p-6 sm:p-8 space-y-5">
            <h3 className="text-lg font-bold text-[#10243A] dark:text-white">
              Enterprise Engagement Standards
            </h3>
            <div className="space-y-4 divide-y divide-slate-200 dark:divide-slate-800">
              <div className="pt-1 flex items-baseline justify-between gap-4">
                <span className="text-sm text-slate-600 dark:text-slate-300">Typical Pilot Budget</span>
                <span className="text-base font-mono font-semibold text-[#10243A] dark:text-white tabular-nums">
                  ₹4,500 – ₹7,000
                </span>
              </div>
              <div className="pt-4 flex items-baseline justify-between gap-4">
                <span className="text-sm text-slate-600 dark:text-slate-300">Project Turnaround</span>
                <span className="text-base font-mono font-semibold text-[#10243A] dark:text-white tabular-nums">
                  1 – 4 Weeks
                </span>
              </div>
              <div className="pt-4 flex items-baseline justify-between gap-4">
                <span className="text-sm text-slate-600 dark:text-slate-300">Student Payout Share</span>
                <span className="text-base font-mono font-semibold text-[#0F9D92] tabular-nums">
                  80% Direct Team Payout
                </span>
              </div>
              <div className="pt-4 flex items-baseline justify-between gap-4">
                <span className="text-sm text-slate-600 dark:text-slate-300">Governance</span>
                <span className="text-sm font-semibold text-[#2563EB] dark:text-blue-400">
                  Charter + Confidentiality Lock
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* C. Four Stakeholder Cards */}
      <section id="stakeholders" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
            Connected Ecosystem
          </p>
          <h2 className="mt-2 text-2xl sm:text-4xl font-bold tracking-tight text-[#10243A] dark:text-white">
            Built for Every Stakeholder in Academia &amp; Industry
          </h2>
          <p className="mt-3 text-slate-600 dark:text-slate-300">
            Dedicated role-based portals empower students, corporate recruiters, university administrators, and faculty mentors.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {STAKEHOLDERS.map((item) => {
            const Icon = item.Icon;
            return (
              <div
                key={item.id}
                className="group bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm hover:shadow-lg transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="overflow-hidden bg-slate-200 dark:bg-slate-800">
                    <img
                      src={item.image}
                      alt={item.alt}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      className="w-full aspect-[4/3] object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  </div>
                  <div className="p-5">
                    <div className="flex items-center gap-2 text-[#2563EB] dark:text-blue-400 mb-2">
                      <Icon className="w-4 h-4" aria-hidden="true" />
                      <h3 className="text-lg font-bold text-[#10243A] dark:text-white">{item.title}</h3>
                    </div>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-2">
                  <button
                    type="button"
                    onClick={() => onNavigate(item.route)}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-[#10243A] dark:text-white bg-[#F5F8FC] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-[#10243A] hover:text-white dark:hover:bg-[#2563EB] transition-colors"
                  >
                    <span>Explore {item.title}</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* D. How IndustryBridge Works */}
      <section className="bg-[#10243A] text-white py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#5EEAD4]">
              How IndustryBridge Works
            </p>
            <h2 className="mt-2 text-2xl sm:text-4xl font-bold tracking-tight text-white">
              Four Steps from Academic Potential to Industry Impact
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {WORKFLOW_STEPS.map((s) => {
              const Icon = s.Icon;
              return (
                <div
                  key={s.step}
                  className="bg-white/5 border border-white/10 rounded-2xl p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-xs font-mono font-bold text-[#5EEAD4]">{s.step}</span>
                      <Icon className="w-5 h-5 text-blue-300" aria-hidden="true" />
                    </div>
                    <h3 className="text-lg font-bold text-white">{s.title}</h3>
                    <p className="mt-2 text-sm text-slate-300 leading-relaxed">{s.body}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* E. Opportunities & Project Scopes */}
      <section id="opportunities" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#0F9D92]">
              Opportunities
            </p>
            <h2 className="mt-2 text-2xl sm:text-4xl font-bold tracking-tight text-[#10243A] dark:text-white">
              Projects, Mentorship, Workshops &amp; Recruitment
            </h2>
            <p className="mt-2 text-slate-600 dark:text-slate-300 max-w-2xl">
              Every engagement builds verifiable skills for students and real operational ROI for businesses.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/auth?role=business&intent=post')}
            className="text-sm font-semibold text-[#2563EB] dark:text-blue-400 hover:underline inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <span>Submit a business problem</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {OPPORTUNITY_PILLARS.map((op) => {
            const Icon = op.Icon;
            return (
              <div
                key={op.title}
                className="bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-[#2563EB] dark:text-blue-400 flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-base font-bold text-[#10243A] dark:text-white">{op.title}</h3>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {op.detail}
                  </p>
                </div>
                <p className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs font-mono font-semibold text-[#0F9D92]">
                  {op.metric}
                </p>
              </div>
            );
          })}
        </div>

        {/* Example Scopes Grid */}
        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {EXAMPLE_PROJECTS.map((item) => (
            <div
              key={item.code}
              className="bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between"
            >
              <div>
                <span className="text-xs font-mono font-semibold text-[#0F9D92]">{item.code}.</span>
                <h3 className="mt-1 text-base font-bold text-[#10243A] dark:text-white">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{item.scope}</p>
              </div>
              <p className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                {item.timeline}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* F. Industry Collaboration & G. Career Development */}
      <section className="bg-white dark:bg-[#0F1E32] border-y border-slate-200 dark:border-slate-800 py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6">
            <div className="rounded-2xl overflow-hidden shadow-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-900">
              <img
                src="/src/assets/images/collaboration_showcase_1795673848945.jpg"
                alt="University-industry networking conference and executive project presentation event"
                referrerPolicy="no-referrer"
                loading="lazy"
                className="w-full aspect-[16/10] object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-6 space-y-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
                Industry Collaboration &amp; Career Development
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-[#10243A] dark:text-white">
                Turning Classroom Capability into Corporate Proof
              </h2>
              <p className="mt-3 text-slate-600 dark:text-slate-300 leading-relaxed">
                Students build verified skill readiness scores across Finance, Marketing, Power BI, and Operations while businesses test real execution before making full-time hiring commitments.
              </p>
            </div>

            {testimonials.length > 0 && (
              <div className="space-y-4">
                {testimonials.map((t) => (
                  <div
                    key={t.id}
                    className="bg-[#F5F8FC] dark:bg-[#10243A] border border-slate-200 dark:border-slate-700 rounded-xl p-5"
                  >
                    <p className="text-sm sm:text-base text-slate-700 dark:text-slate-200 leading-relaxed">
                      “{t.testimonial}”
                    </p>
                    <div className="mt-3 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-semibold text-[#10243A] dark:text-white">{t.businessName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">Usefulness {t.usefulness}/5</span>
                      <span aria-hidden="true">·</span>
                      <span>{t.onTime ? 'Delivered on time' : 'Completed'}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="max-w-4xl mx-auto px-4 sm:px-6 py-16">
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#10243A] dark:text-white">
          Frequently Asked Questions
        </h2>
        <div className="mt-8 divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q} className="py-4">
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full flex items-center justify-between gap-4 text-left py-1"
                  aria-expanded={isOpen}
                >
                  <span className="text-base font-semibold text-[#10243A] dark:text-white">{item.q}</span>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
                  )}
                </button>
                {isOpen && (
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed pr-8">
                    {item.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* H. Final CTA Section */}
      <section className="bg-gradient-to-r from-[#10243A] to-[#173B61] text-white py-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center">
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
            Build the Future Together.
          </h2>
          <p className="mt-3 text-base text-slate-200 max-w-2xl mx-auto">
            Join DGU IndustryBridge to connect academic talent, faculty expertise, and high-growth industry partners in one collaborative platform.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => onNavigate(currentUser ? dashboardRoute : '/auth?role=student')}
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-blue-500 transition-colors"
            >
              <span>Explore Opportunities</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/auth?role=business&intent=post')}
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-[#10243A] bg-white rounded-lg hover:bg-slate-100 transition-colors"
            >
              <span>Partner With Us</span>
            </button>
          </div>
        </div>
      </section>

      {/* Enterprise Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1623]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <p className="text-sm font-bold text-[#10243A] dark:text-white">DGU IndustryBridge</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Bridging Education with Industry · Selaqui &amp; Dehradun Ecosystem
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-slate-600 dark:text-slate-300">
            <button type="button" onClick={() => setBookingOpen(true)} className="hover:text-[#2563EB]">
              Book 15-min discussion
            </button>
            <button type="button" onClick={() => onNavigate('/auth')} className="hover:text-[#2563EB]">
              Portal Sign In
            </button>
            {onToggleTheme && (
              <button
                type="button"
                onClick={onToggleTheme}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Toggle color theme"
              >
                {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                <span>{darkMode ? 'Light' : 'Dark'}</span>
              </button>
            )}
          </div>
        </div>
      </footer>

      {/* 15-Minute Discovery Booking Modal */}
      {bookingOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="booking-modal-title"
            className="bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-700 rounded-xl max-w-lg w-full p-6 shadow-xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="booking-modal-title" className="text-lg font-bold text-slate-900 dark:text-white">
                  Book a 15-minute discussion
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                  Identify one business problem that could be solved through a short-term student project.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBookingOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Close booking dialog"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {bookingStatus === 'success' ? (
              <div className="mt-6 p-5 bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 rounded-lg">
                <div className="flex items-center gap-2 text-teal-800 dark:text-teal-300 font-semibold text-sm">
                  <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                  <span>Discussion request received</span>
                </div>
                <p className="mt-2 text-sm text-teal-900 dark:text-teal-200">
                  Our IndustryBridge coordinator will reach out on WhatsApp or phone to confirm your 15-minute slot.
                </p>
                <button
                  type="button"
                  onClick={() => setBookingOpen(false)}
                  className="mt-4 px-4 py-2 text-sm font-medium text-white bg-[#10243A] rounded-lg"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleBookSubmit} className="mt-5 space-y-4">
                {bookingError && (
                  <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                    {bookingError}
                  </p>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1" htmlFor="bk-biz">
                      Business Name
                    </label>
                    <input
                      id="bk-biz"
                      required
                      value={bookingForm.businessName}
                      onChange={(e) => setBookingForm({ ...bookingForm, businessName: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg"
                      placeholder="e.g. Doon Precision Packaging"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1" htmlFor="bk-contact">
                      Your Name
                    </label>
                    <input
                      id="bk-contact"
                      required
                      value={bookingForm.contactName}
                      onChange={(e) => setBookingForm({ ...bookingForm, contactName: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg"
                      placeholder="Owner or Manager"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1" htmlFor="bk-phone">
                      Phone / WhatsApp
                    </label>
                    <input
                      id="bk-phone"
                      required
                      value={bookingForm.phone}
                      onChange={(e) => setBookingForm({ ...bookingForm, phone: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg"
                      placeholder="+91 98..."
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1" htmlFor="bk-email">
                      Email
                    </label>
                    <input
                      id="bk-email"
                      type="email"
                      required
                      value={bookingForm.email}
                      onChange={(e) => setBookingForm({ ...bookingForm, email: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg"
                      placeholder="you@company.in"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1" htmlFor="bk-slot">
                    Preferred Call Window
                  </label>
                  <select
                    id="bk-slot"
                    value={bookingForm.preferredSlot}
                    onChange={(e) => setBookingForm({ ...bookingForm, preferredSlot: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg"
                  >
                    <option>Weekday Morning (10:30 AM – 1:00 PM)</option>
                    <option>Weekday Afternoon (2:30 PM – 5:00 PM)</option>
                    <option>Saturday Morning (11:00 AM – 1:00 PM)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1" htmlFor="bk-topic">
                    Brief Problem Topic (optional)
                  </label>
                  <textarea
                    id="bk-topic"
                    rows={2}
                    value={bookingForm.topic}
                    onChange={(e) => setBookingForm({ ...bookingForm, topic: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg"
                    placeholder="e.g. Monthly distributor sales sheet consolidation"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setBookingOpen(false)}
                    className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={bookingStatus === 'submitting'}
                    className="px-4 py-2 text-sm font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-blue-700 disabled:opacity-50"
                  >
                    {bookingStatus === 'submitting' ? 'Sending...' : 'Confirm Booking'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
