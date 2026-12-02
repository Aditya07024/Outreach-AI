import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useClerk } from '@clerk/clerk-react';
import { SEOHead } from '../components/SEOHead';
import { trackSignUpClick, trackExtensionInstallClick } from '../utils/analytics';
import logo from '../assets/logo.png';
import { 
  Sparkles, 
  Mail, 
  CheckCircle2, 
  ShieldCheck, 
  KeyRound, 
  Lock, 
  AlertCircle, 
  Clock, 
  ArrowRight, 
  Check,
  ChevronDown,
  PlayCircle,
  FileText,
  Layers,
  ArrowUpRight
} from 'lucide-react';

interface LandingPageProps {
  onAuthenticated: () => void;
  initialPaymentRequiredUserId: string | null;
  onClearPaymentRequired: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ 
  onAuthenticated, 
  initialPaymentRequiredUserId, 
  onClearPaymentRequired 
}) => {
  const navigate = useNavigate();
  const clerk = useClerk();
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [passcode, setPasscode] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Mock payment simulator state
  const [showMockPaymentModal, setShowMockPaymentModal] = useState(false);
  const [mockOrderId, setMockOrderId] = useState<string | null>(null);
  const [selectedPlan, setSelectedPlan] = useState<'yearly' | 'lifetime' | null>(null);

  // FAQ Accordion State
  const [activeFaq, setActiveFaq] = useState<number | null>(null);

  // Waitlist Modal State
  const [showWaitlistModal, setShowWaitlistModal] = useState(false);
  const [selectedRolePack, setSelectedRolePack] = useState('Founders & CEOs');
  const [waitlistEmail, setWaitlistEmail] = useState('');
  const [waitlistSubmitted, setWaitlistSubmitted] = useState(false);
  const [isSubmittingWaitlist, setIsSubmittingWaitlist] = useState(false);
  const [waitlistError, setWaitlistError] = useState('');

  const handleOpenWaitlist = (rolePackName: string) => {
    setSelectedRolePack(rolePackName);
    setWaitlistSubmitted(false);
    setWaitlistError('');
    setShowWaitlistModal(true);
  };

  const handleWaitlistSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!waitlistEmail.trim() || !waitlistEmail.includes('@')) {
      setWaitlistError('Please enter a valid email address.');
      return;
    }

    setIsSubmittingWaitlist(true);
    setWaitlistError('');

    try {
      const res = await fetch('/api/waitlist/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: waitlistEmail,
          rolePack: selectedRolePack,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to submit request');

      setWaitlistSubmitted(true);
    } catch (err: any) {
      setWaitlistError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setIsSubmittingWaitlist(false);
    }
  };

  // Load Razorpay standard script dynamically
  useEffect(() => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    document.body.appendChild(script);
    return () => {
      document.body.removeChild(script);
    };
  }, []);

  // Update dynamic SEO title and description
  useEffect(() => {
    document.title = "Outreach AI – Smart B2B Cold Outreach & Career Email Automation";
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute('content', 'Outreach AI helps businesses, sales teams, startup founders, and job seekers automate personalized cold emails using secure Google OAuth, FreeLLMAPI, lead lists, and campaign tracking.');
    }
  }, []);

  const handleSignIn = (location?: string | React.MouseEvent) => {
    const loc = typeof location === 'string' ? location : 'navbar_login';
    trackSignUpClick(loc);
    if (clerk && clerk.openSignIn) {
      clerk.openSignIn();
    }
  };

  const handleSignUp = (location?: string | React.MouseEvent) => {
    const loc = typeof location === 'string' ? location : 'hero_get_started';
    trackSignUpClick(loc);
    if (clerk && clerk.openSignUp) {
      clerk.openSignUp();
    }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passcode.trim()) return;

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      const res = await fetch('/api/auth/google/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passcode })
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || 'Incorrect passcode');

      localStorage.setItem('token', data.token);
      onAuthenticated();
    } catch (err: any) {
      setErrorMsg(err.message || 'Incorrect passcode');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStartPurchase = async (plan: 'yearly' | 'lifetime') => {
    setErrorMsg(null);
    setIsSubmitting(true);
    setSelectedPlan(plan);

    try {
      const res = await fetch('/api/auth/google/razorpay/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan })
      });
      const order = await res.json();

      if (!res.ok) throw new Error(order.error || 'Failed to create payment order');
      if (!order.id) throw new Error('Payment order is missing an order ID. Please try again.');

      if (order.mock) {
        setMockOrderId(order.id);
        setShowMockPaymentModal(true);
        setIsSubmitting(false);
        return;
      }

      // Validate Razorpay is loaded
      if (!(window as any).Razorpay) {
        throw new Error('Payment gateway failed to load. Please refresh and try again.');
      }

      // Initialize real Razorpay Checkout modal
      const options = {
        key: order.key_id || 'rzp_test_yourkeyid',
        amount: order.amount,
        currency: order.currency,
        name: 'Outreach AI',
        description: `${plan === 'yearly' ? 'Yearly Subscription' : 'Lifetime Access License'}`,
        order_id: order.id,
        handler: async function (response: any) {
          try {
            const verifyRes = await fetch('/api/auth/google/razorpay/verify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                plan
              })
            });
            const verifyData = await verifyRes.json();
            if (verifyData.success) {
              localStorage.setItem('token', verifyData.token);
              onAuthenticated();
            } else {
              setErrorMsg('Payment verification failed.');
            }
          } catch (err) {
            setErrorMsg('Failed to verify payment with server.');
          }
        },
        prefill: {
          name: 'Developer Applicant',
          email: 'candidate@example.com'
        },
        theme: {
          color: '#2563eb'
        }
      };

      const rzp = new (window as any).Razorpay(options);
      rzp.open();
    } catch (err: any) {
      setErrorMsg(err.message || 'Payment server connection failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyMockPayment = async () => {
    if (!mockOrderId || !selectedPlan) return;
    setIsSubmitting(true);
    try {
      const res = await fetch('/api/auth/google/razorpay/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          razorpay_order_id: mockOrderId,
          razorpay_payment_id: `pay_mock_${Date.now()}`,
          plan: selectedPlan
        })
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error((errData as any).error || `Verification failed (${res.status})`);
      }
      const data = await res.json();
      if (data.success) {
        localStorage.setItem('token', data.token);
        onAuthenticated();
      } else {
        setErrorMsg('Simulated verification failed.');
      }
    } catch (err) {
      setErrorMsg('Failed to process simulated license.');
    } finally {
      setIsSubmitting(false);
      setShowMockPaymentModal(false);
    }
  };

  const toggleFaq = (idx: number) => {
    setActiveFaq(activeFaq === idx ? null : idx);
  };

  return (
    <div 
      className="min-h-screen bg-white text-neutral-800 flex flex-col justify-between overflow-x-hidden relative selection:bg-blue-500/20 bg-[radial-gradient(#e5e7eb_1.5px,transparent_1.5px)] [background-size:24px_24px]"
      style={{ zoom: 1.1 }}
    >
      
      {/* Inline styles for custom premium animations */}
      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        @keyframes pulseGlow {
          0%, 100% {
            opacity: 0.15;
            transform: scale(1);
          }
          50% {
            opacity: 0.25;
            transform: scale(1.05);
          }
        }
        .animate-fade-in-up {
          opacity: 1;
          animation: fadeInUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        @media (prefers-reduced-motion: reduce) {
          .animate-fade-in-up, .animate-pulse-glow {
            animation: none !important;
            opacity: 1 !important;
          }
        }
        .animate-pulse-glow {
          animation: pulseGlow 8s ease-in-out infinite;
        }
        .animation-delay-100 { animation-delay: 100ms; }
        .animation-delay-200 { animation-delay: 200ms; }
        .animation-delay-300 { animation-delay: 300ms; }
        .animation-delay-400 { animation-delay: 400ms; }
        .animation-delay-500 { animation-delay: 500ms; }
      `}} />

      <SEOHead 
        title="Outreach AI – AI Job Application & Recruiter Email Automation"
        description="Automate personalized job applications and recruiter outreach with AI, Chrome MV3 email extraction, and secure Gmail OAuth. Send tailored cold emails with resumes attached."
        canonicalPath="/"
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          "name": "Outreach AI",
          "operatingSystem": "Web, Chrome OS, Windows, macOS, Linux",
          "applicationCategory": "BusinessApplication",
          "description": "Automate personalized job applications and recruiter outreach with AI, Chrome MV3 email extraction, and secure Gmail OAuth.",
          "url": "https://outreach.aditya07.me/",
          "offers": {
            "@type": "Offer",
            "price": "299",
            "priceCurrency": "INR"
          }
        }}
      />

      {/* Main Sky Blue Grid Hero Banner Wrapper */}
      <div className="w-full bg-[#f3f8ff]">
        <div className="w-full bg-[#70a6ff] bg-[linear-gradient(to_right,rgba(255,255,255,0.15)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.15)_1px,transparent_1px)] [background-size:40px_40px] px-6 md:px-16 pt-8 pb-28 rounded-b-[48px] shadow-lg relative overflow-hidden">
            
            {/* Soft decorative background glows inside the banner */}
            <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] rounded-full bg-white/20 blur-[120px] pointer-events-none" />
            <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-blue-300/30 blur-[130px] pointer-events-none animate-pulse-glow" />

            {/* Floating White Navbar Capsule */}
            <header className="w-full max-w-[1000px] mx-auto bg-white/95 backdrop-blur-md rounded-full px-6 py-2 flex items-center justify-between shadow-lg shadow-black/5 border border-white/20 relative z-50">
              <div className="flex items-center gap-2">
                <img alt="Outreach AI" width="24" height="24" fetchPriority="high" decoding="sync" className="h-6 w-6 object-contain" src={logo} />
                <span className="text-base font-black text-neutral-900 tracking-tight">Outreach AI</span>
              </div>
              
              <nav className="hidden md:flex gap-8 text-sm font-bold text-neutral-500" aria-label="Main Navigation Menu">
                <a className="hover:text-black transition-colors" href="#features">Features</a>
                <a className="hover:text-black transition-colors" href="#how-it-works">How it works</a>
                <a className="hover:text-black transition-colors" href="/pricing">Pricing</a>
                <a className="hover:text-black transition-colors" href="#faq">FAQ</a>
                <a className="hover:text-black transition-colors" href="/support">Support</a>
              </nav>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => navigate('/admin-portal')}
                  className="px-4 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-600 font-bold rounded-full text-sm transition-colors cursor-pointer"
                  aria-label="Admin Portal"
                >
                  Admin
                </button>

                <button 
                  onClick={handleSignIn}
                  className="bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold px-5 py-2 rounded-full text-sm flex items-center gap-1.5 transition-all cursor-pointer shadow-md shadow-blue-500/10 hover:scale-95"
                  aria-label="Sign in"
                >
                  Login
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </header>

            {/* Hero Main Content Grid */}
            <div className="grid lg:grid-cols-12 gap-12 items-center w-full mt-16 md:mt-20 max-w-[1000px] mx-auto text-left relative z-10">
              
              {/* Left Column: Title Copy & Subtitle */}
              <div className="space-y-6 lg:col-span-7 text-left text-white animate-fade-in-up">
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/20 border border-white/30 text-white text-sm font-mono font-bold tracking-widest uppercase">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Outreach AI for Business & Career</span>
                </div>

                <h1 className="text-4xl md:text-5xl lg:text-6xl font-black leading-tight tracking-tight text-white">
                  Send Personalized Cold Emails <br/>to Anyone on Autopilot
                </h1>

                <p className="text-sm md:text-base text-white/90 max-w-md leading-relaxed animate-fade-in-up animation-delay-200">
                  Built for businesses, agency founders, sales reps, and job seekers. Connect your Gmail, import verified prospect lists, and let AI generate & send personalized emails safely.
                </p>

                <div className="flex flex-wrap gap-3.5 items-center pt-2 animate-fade-in-up animation-delay-300">
                  <button
                    onClick={handleSignUp}
                    className="bg-black hover:bg-neutral-900 text-white font-bold px-8 py-3.5 rounded-full hover:scale-95 transition-all text-sm cursor-pointer shadow-xl shadow-black/20"
                    aria-label="Get Started"
                  >
                    Get Started
                  </button>
                  <a
                    href="#how-it-works"
                    className="text-white hover:text-white/80 font-bold text-sm flex items-center gap-1.5 transition-all"
                    aria-label="Request a Demo"
                  >
                    Request a Demo <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              {/* Right Column: Premium white Dashboard Mockup with Glass Gating Overlay */}
              <div className="lg:col-span-5 relative animate-fade-in-up animation-delay-200">
                {/* Underlying White Dashboard Mockup Card */}
                <div className="w-full bg-white rounded-2xl p-4 shadow-[0_20px_50px_rgba(0,0,0,0.06)] border border-neutral-100/80 font-sans text-neutral-800 space-y-4">
                  {/* Header Controls */}
                  <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
                    <div className="flex items-center gap-1.5">
                      <div className="w-2.5 h-2.5 rounded-full bg-rose-400" />
                      <div className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                      <div className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                    </div>
                    <div className="text-xs text-neutral-400 font-mono">outreach-ai.dashboard</div>
                    <div className="w-8" />
                  </div>
                  
                  <div className="grid grid-cols-12 gap-3">
                    {/* Mini Sidebar */}
                    <div className="col-span-3 border-r border-neutral-100 pr-2.5 space-y-4">
                      <div className="flex items-center gap-1">
                        <img alt="logo" width="14" height="14" decoding="async" className="w-3.5 h-3.5 object-contain" src={logo} />
                        <span className="text-xs font-bold text-neutral-900 tracking-tight">Outreach AI</span>
                      </div>
                      
                      <div className="space-y-1.5">
                        <div className="px-2 py-1 rounded bg-blue-50 text-blue-600 text-xs font-bold flex items-center gap-1">
                          <Layers className="w-2.5 h-2.5" />
                          Overview
                        </div>
                        <div className="px-2 py-1 rounded text-neutral-500 hover:bg-neutral-50 text-xs font-semibold flex items-center gap-1">
                          <Mail className="w-2.5 h-2.5" />
                          Campaigns
                        </div>
                        <div className="px-2 py-1 rounded text-neutral-500 hover:bg-neutral-50 text-xs font-semibold flex items-center gap-1">
                          <Clock className="w-2.5 h-2.5" />
                          Queue
                        </div>
                        <div className="px-2 py-1 rounded text-neutral-500 hover:bg-neutral-50 text-xs font-semibold flex items-center gap-1">
                          <KeyRound className="w-2.5 h-2.5" />
                          Settings
                        </div>
                      </div>
                    </div>
                    
                    {/* Main body stats */}
                    <div className="col-span-9 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-neutral-900">Outbox Queue Overview</span>
                        <span className="text-xs bg-emerald-100 text-emerald-850 px-1.5 py-0.5 rounded-full font-bold">Active</span>
                      </div>
                      
                      {/* Stats Row */}
                      <div className="grid grid-cols-3 gap-1.5">
                        <div className="bg-neutral-50 p-1.5 rounded-lg border border-neutral-100 space-y-0.5">
                          <span className="text-sm text-neutral-400 block font-bold uppercase">Drafts</span>
                          <span className="text-sm font-extrabold text-neutral-800 block">230</span>
                          <span className="text-sm text-emerald-600 font-bold block">+8.2%</span>
                        </div>
                        <div className="bg-neutral-50 p-1.5 rounded-lg border border-neutral-100 space-y-0.5">
                          <span className="text-sm text-neutral-400 block font-bold uppercase">Sent</span>
                          <span className="text-sm font-extrabold text-neutral-800 block">2,648</span>
                          <span className="text-sm text-emerald-600 font-bold block">+6.2%</span>
                        </div>
                        <div className="bg-neutral-50 p-1.5 rounded-lg border border-neutral-100 space-y-0.5">
                          <span className="text-sm text-neutral-400 block font-bold uppercase">Delays</span>
                          <span className="text-sm font-extrabold text-neutral-800 block">99.8%</span>
                          <span className="text-sm text-emerald-600 font-bold block">Safe</span>
                        </div>
                      </div>
                      
                      {/* Mini chart */}
                      <div className="border border-neutral-100 p-2 rounded-lg space-y-1">
                        <div className="text-xs font-bold text-neutral-905">Campaign response rates</div>
                        <div className="flex items-end justify-between h-10 pt-1">
                          <div className="w-1.5 bg-blue-500 rounded-t h-3" />
                          <div className="w-1.5 bg-blue-300 rounded-t h-5" />
                          <div className="w-1.5 bg-blue-500 rounded-t h-8" />
                          <div className="w-1.5 bg-blue-400 rounded-t h-6" />
                          <div className="w-1.5 bg-blue-500 rounded-t h-9" />
                          <div className="w-1.5 bg-blue-300 rounded-t h-4" />
                          <div className="w-1.5 bg-blue-500 rounded-t h-7" />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                
                {/* Glassmorphic Gating Overlay Card */}
                <div className="absolute inset-0 bg-white/45 backdrop-blur-[3px] rounded-2xl flex items-center justify-center p-4">
                  <div className="w-full bg-white/95 border border-neutral-100 rounded-xl p-5 shadow-xl space-y-4">
                    
                    {errorMsg && (
                      <div className="flex gap-2 p-2.5 bg-rose-50 border border-rose-100 rounded-lg text-rose-700 text-sm items-center">
                        <AlertCircle className="w-3.5 h-3.5 flex-shrink-0 text-rose-500" />
                        <span>{errorMsg}</span>
                      </div>
                    )}

                    {initialPaymentRequiredUserId ? (
                      // Payment Gating Card
                      <div className="space-y-4 text-center">
                        <div className="space-y-1">
                          <h3 className="text-xs font-bold text-neutral-905">Unlock Outreach AI</h3>
                          <p className="text-sm text-neutral-500 font-medium">Choose a subscription option to launch your career outreach campaign.</p>
                        </div>

                        <div className="space-y-2">
                          <div className="p-3 bg-neutral-50 border border-neutral-200 rounded-lg flex justify-between items-center hover:border-blue-500 transition-colors">
                            <div className="text-left space-y-0.5">
                              <h4 className="text-sm font-bold text-neutral-805">Yearly Plan</h4>
                              <span className="text-xs text-neutral-500">₹100/year</span>
                            </div>
                            <button
                              onClick={() => handleStartPurchase('yearly')}
                              disabled={isSubmitting}
                              className="px-3 py-1 bg-neutral-900 hover:bg-black text-white text-xs font-bold rounded cursor-pointer"
                              aria-label="Select Yearly Plan for 100 Rupees per year"
                            >
                              Select
                            </button>
                          </div>

                          <div className="p-3 bg-blue-50/50 border border-blue-200 rounded-lg flex justify-between items-center hover:border-blue-500 transition-colors relative">
                            <div className="absolute top-0 right-2 translate-y-[-50%] px-1 py-0.5 rounded bg-blue-600 text-white text-sm font-bold uppercase tracking-wide">
                              Best Value
                            </div>
                            <div className="text-left space-y-0.5">
                              <h4 className="text-sm font-bold text-neutral-805">Lifetime Plan</h4>
                              <span className="text-xs text-blue-600 font-bold">₹300 once</span>
                            </div>
                            <button
                              onClick={() => handleStartPurchase('lifetime')}
                              disabled={isSubmitting}
                              className="px-3 py-1 bg-blue-600 text-white hover:bg-blue-700 text-xs font-bold rounded cursor-pointer shadow-md shadow-blue-500/10"
                              aria-label="Unlock Lifetime Plan for 300 Rupees once"
                            >
                              Unlock
                            </button>
                          </div>
                        </div>

                        <button
                          onClick={onClearPaymentRequired}
                          className="w-full py-1.5 border border-neutral-200 text-neutral-500 hover:text-neutral-700 text-sm font-bold rounded-lg cursor-pointer"
                          aria-label="Cancel and Sign Out"
                        >
                          Cancel / Sign Out
                        </button>
                      </div>
                    ) : showAdminLogin ? (
                      // Admin Login Card
                      <form onSubmit={handleAdminLogin} className="space-y-3 text-center">
                        <div className="space-y-1">
                          <h3 className="text-xs font-bold text-neutral-900">Admin Authentication</h3>
                          <p className="text-sm text-neutral-500 font-medium">Enter passcode to view administrative dashboard.</p>
                        </div>
                        <input
                          type="password"
                          required
                          value={passcode}
                          onChange={(e) => setPasscode(e.target.value)}
                          placeholder="Enter passcode"
                          className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs focus:outline-none focus:border-blue-500 text-neutral-805"
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => setShowAdminLogin(false)}
                            className="w-1/2 py-1.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-600 font-bold rounded-lg text-sm cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            disabled={isSubmitting}
                            className="w-1/2 py-1.5 bg-blue-600 hover:bg-blue-750 text-white font-bold rounded-lg text-sm cursor-pointer"
                          >
                            {isSubmitting ? 'Verifying...' : 'Verify'}
                          </button>
                        </div>
                      </form>
                    ) : (
                      // Google Sign-In Card
                      <div className="space-y-4 text-center">
                        <div className="space-y-1">
                          <div className="flex items-center justify-center gap-1.5 py-0.5 px-2.5 rounded-full bg-blue-50 border border-blue-100 text-blue-600 text-xs font-mono w-fit mx-auto">
                            <Lock className="w-2.5 h-2.5 text-blue-500" />
                            <span>Secure Google Sign-In</span>
                          </div>
                          <h3 className="text-xs font-bold text-neutral-900 tracking-tight">Access Dashboard</h3>
                          <p className="text-sm text-neutral-500 leading-normal">
                            Sign in with Clerk to set up campaigns, upload resumes, and manage professional career outreach.
                          </p>
                        </div>

                        <button
                          onClick={handleSignIn}
                          className="w-full py-2.5 bg-black hover:bg-neutral-900 text-white border border-neutral-800 hover:border-black text-sm font-bold rounded-xl transition-all duration-300 shadow-sm flex items-center justify-center gap-2 active:scale-[0.98] cursor-pointer"
                          aria-label="Sign in"
                        >
                          Sign In / Sign Up
                        </button>

                        <div className="pt-3 border-t border-neutral-100 text-left space-y-1.5 text-xs text-neutral-450 leading-relaxed">
                          <div className="flex items-center gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0" />
                            <span><strong>Zero Password Storage</strong>: authenticated directly via official Google OAuth handshake.</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0" />
                            <span><strong>Safety Delays</strong>: sequence emails safely with customizable anti-spam delays.</span>
                          </div>
                        </div>
                      </div>
                    )}

                  </div>
                </div>
              </div>

            </div>

          </div>
        </div>

      {/* Social Proof Partners Banner */}
      <section className="py-12 border-b border-neutral-100 bg-[#f8faff] z-10 relative">
        <div className="max-w-[1000px] mx-auto px-6">
          <p className="text-sm font-mono tracking-[0.2em] text-neutral-400 text-center uppercase mb-8">
            Designed for businesses, agencies, founders & job seekers at
          </p>
          <div className="flex flex-wrap justify-center items-center gap-8 md:gap-16 opacity-70 grayscale hover:opacity-100 hover:grayscale-0 transition-all duration-500 text-xs font-black tracking-tighter text-neutral-600">
            <span>B2B AGENCIES</span>
            <span>STARTUP FOUNDERS</span>
            <span>SALES & PROSPECTING</span>
            <span>CONSULTING FIRMS</span>
            <span>JOB SEEKERS & RECRUITERS</span>
          </div>
        </div>
      </section>

      {/* Unique Value Proposition Comparison Section */}
      <section className="py-20 px-6 max-w-[1000px] mx-auto z-10 relative border-b border-neutral-100 bg-neutral-50/30 rounded-3xl my-12 animate-fade-in-up" id="why-different">
        <div className="text-center mb-12 space-y-3">
          <span className="text-sm font-mono tracking-widest text-[#2563eb] uppercase font-bold">The Difference</span>
          <h2 className="text-3xl font-black tracking-tight text-neutral-900">
            Why not just copy-paste drafts manually?
          </h2>
          <p className="text-sm text-neutral-500 max-w-xl mx-auto leading-relaxed">
            Writing pitches one-by-one is slow and prone to errors. Outreach AI makes it easy, quick, and safe.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-8">
          {/* Manual Workflow */}
          <div className="bg-white p-6 rounded-2xl border border-neutral-200/60 space-y-4">
            <h3 className="text-base font-bold text-neutral-500 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-neutral-400" />
              Manual Copy-Pasting (Gemini + Gmail)
            </h3>
            <ul className="space-y-3 text-xs text-neutral-500">
              <li className="flex items-start gap-2">
                <span className="text-rose-500 font-bold">✕</span>
                <span><strong>Hours of copy-pasting</strong>: You have to copy the recruiter's name, company, and job info for every single email.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-rose-500 font-bold">✕</span>
                <span><strong>Forget attachments</strong>: It's easy to forget to attach your resume or attach the wrong version of your CV to a draft.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-rose-500 font-bold">✕</span>
                <span><strong>Hard to track</strong>: You have to manually track who you have already emailed in a messy spreadsheet.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-rose-500 font-bold">✕</span>
                <span><strong>Spam warning</strong>: Sending too many emails manually all at once can get your Gmail account flagged.</span>
              </li>
            </ul>
          </div>

          {/* Outreach AI Automated Pipeline */}
          <div className="bg-blue-50/20 p-6 rounded-2xl border border-blue-200/80 space-y-4 shadow-sm shadow-blue-500/5">
            <h3 className="text-base font-bold text-[#2563eb] flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#2563eb]" />
              Outreach AI (Automated & Safe)
            </h3>
            <ul className="space-y-3 text-xs text-neutral-700">
              <li className="flex items-start gap-2">
                <span className="text-emerald-500 font-bold">✓</span>
                <span><strong>One-click import</strong>: Upload a list of recruiters or grab them directly from LinkedIn with a simple click.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-emerald-500 font-bold">✓</span>
                <span><strong>Automatic drafting</strong>: Instantly generates unique, custom emails for every recruiter matching your resume.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-emerald-500 font-bold">✓</span>
                <span><strong>Easy review dashboard</strong>: See and edit all your email drafts in one place before sending.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-emerald-500 font-bold">✓</span>
                <span><strong>Safe sending</strong>: Sends your emails one-by-one with natural pauses, keeping your Gmail account safe and healthy.</span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Feature Bento Grid Section */}
      <section className="py-24 px-6 max-w-[1000px] mx-auto z-10 relative" id="features">
        <div className="text-center mb-16 space-y-3">
          <span className="text-sm font-mono tracking-widest text-[#2563eb] uppercase font-bold">Capabilities</span>
          <h2 className="text-3xl font-black tracking-tight text-neutral-900">
            Everything you need to apply at scale
          </h2>
          <p className="text-sm text-neutral-500 max-w-xl mx-auto leading-relaxed">
            No copy-pasting. No spreadsheet clutter. Just a simple workflow to get you hired.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-neutral-800">
          
          {/* Card 1: Bulk Campaign Pitch Drafting (2 Cols) */}
          <div className="md:col-span-2 rounded-2xl p-6 bg-[#f8faff] border border-neutral-200/60 hover:border-blue-400/40 transition-all duration-300 hover:scale-[1.01] hover:-translate-y-0.5 relative overflow-hidden group flex flex-col justify-between min-h-[240px] hover:shadow-xl hover:shadow-blue-500/5">
            <div className="space-y-4 z-10">
              <Mail className="w-8 h-8 text-blue-500" />
              <h3 className="text-base font-bold text-neutral-900">Personalized Email Writing</h3>
              <p className="text-sm text-neutral-500 max-w-md leading-relaxed">
                Every email is tailored. The system matches the recruiter's job details to your skills to write a pitch that gets replies.
              </p>
            </div>
            {/* Visual simulation elements */}
            <div className="mt-6 flex gap-4 translate-y-4 group-hover:translate-y-0 transition-transform duration-500 w-full max-w-sm">
              <div className="bg-white rounded-xl p-3 border border-neutral-200/60 flex-1 space-y-2 shadow-sm">
                <div className="h-1.5 w-2/3 bg-blue-500/20 rounded" />
                <div className="h-1.5 w-full bg-neutral-200/40 rounded" />
                <div className="h-1.5 w-1/2 bg-neutral-200/40 rounded" />
              </div>
              <div className="bg-white rounded-xl p-3 border border-blue-200 flex-1 space-y-2 shadow-sm">
                <div className="h-1.5 w-2/3 bg-blue-500/30 rounded" />
                <div className="h-1.5 w-full bg-blue-100 rounded" />
                <div className="h-1.5 w-4/5 bg-blue-100 rounded" />
              </div>
            </div>
          </div>

          {/* Card 2: Resume Parsing (1 Col) */}
          <div className="rounded-2xl p-6 bg-[#f8faff] border border-neutral-200/60 hover:border-blue-400/40 transition-all duration-300 hover:scale-[1.01] hover:-translate-y-0.5 flex flex-col justify-between min-h-[240px] hover:shadow-xl hover:shadow-blue-500/5">
            <FileText className="w-8 h-8 text-cyan-500" />
            <div className="space-y-2">
              <h3 className="text-base font-bold text-neutral-900">Resume Attachment</h3>
              <p className="text-sm text-neutral-500 leading-relaxed">
                Upload your resume once. The tool automatically attaches it to your outreach emails, ensuring you never forget it.
              </p>
            </div>
          </div>

          {/* Card 3: Gmail Integration (1 Col) */}
          <div className="rounded-2xl p-6 bg-[#f8faff] border border-neutral-200/60 hover:border-blue-400/40 transition-all duration-300 hover:scale-[1.01] hover:-translate-y-0.5 flex flex-col justify-between min-h-[240px] hover:shadow-xl hover:shadow-blue-500/5">
            <ShieldCheck className="w-8 h-8 text-blue-500" />
            <div className="space-y-2">
              <h3 className="text-base font-bold text-neutral-900">Gmail Integration</h3>
              <p className="text-sm text-neutral-500 leading-relaxed">
                Connects securely with your own Gmail account. All emails are sent directly from your address so they look personal.
              </p>
            </div>
          </div>

          {/* Card 4: Excel/CSV Upload (2 Cols) */}
          <div className="md:col-span-2 rounded-2xl p-6 bg-[#f8faff] border border-neutral-200/60 hover:border-blue-400/40 transition-all duration-300 hover:scale-[1.01] hover:-translate-y-0.5 flex flex-col justify-between relative overflow-hidden group min-h-[240px] hover:shadow-xl hover:shadow-blue-500/5">
            <div className="flex flex-col sm:flex-row gap-6 items-start sm:items-center justify-between w-full h-full">
              <div className="space-y-4 flex-1">
                <Layers className="w-8 h-8 text-amber-500" />
                <h3 className="text-base font-bold text-neutral-900">Excel/CSV Upload</h3>
                <p className="text-sm text-neutral-500 leading-relaxed">
                  Have a list of recruiters? Upload your list and the tool will handle the rest, queueing up custom drafts for everyone.
                </p>
              </div>
              {/* Visual simulation spreadsheet overlay */}
              <div className="flex-1 w-full bg-white p-4 rounded-xl border border-neutral-200 font-mono text-xs text-neutral-500 space-y-2 shadow-sm">
                <div className="grid grid-cols-4 border-b border-neutral-100 pb-1.5">
                  <span>Company</span><span>Role</span><span>Contact</span><span>Status</span>
                </div>
                <div className="grid grid-cols-4 gap-y-1.5">
                  <span>Apple</span><span>UX Lead</span><span>...</span><span className="text-blue-500 font-bold">Drafting</span>
                  <span>Tesla</span><span>AI Eng</span><span>...</span><span className="text-emerald-500 font-bold">Ready</span>
                </div>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* How it Works Section */}
      <section className="py-24 border-t border-neutral-100 bg-[#f8faff]" id="how-it-works">
        <div className="max-w-[1000px] mx-auto px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-16 gap-6">
            <div className="space-y-2">
              <span className="text-sm font-mono tracking-widest text-blue-600 uppercase font-bold">Process</span>
              <h2 className="text-3xl font-black tracking-tight text-neutral-900">Zero to Sent in 4 Minutes</h2>
            </div>
            <p className="text-sm text-neutral-500 max-w-xs leading-relaxed">
              Stop staring at a blank screen. Let our intelligent workflow handle the heavy lifting of job applications.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 relative">
            {/* Step lines connector */}
            <div className="hidden lg:block absolute top-6 left-12 right-12 h-[1px] bg-neutral-200" />
            
            {[
              { step: '1', title: 'Upload Resume', desc: 'Simply drop your CV. Our engine extracts core skills and parses job roles.' },
              { step: '2', title: 'Link Gmail', desc: 'Connect via Google OAuth secure token. No credentials saved.' },
              { step: '3', title: 'Queue Campaigns', desc: 'Import recruiter databases or capture contacts from LinkedIn in one click.' },
              { step: '4', title: 'Sequential Send', desc: 'Approve drafts in your Outbox; our engine dispatches them with safe delays.' }
            ].map((item, idx) => (
              <div key={idx} className="space-y-4 group relative hover:translate-y-[-2px] transition-transform duration-300">
                <div className="w-12 h-12 rounded-full bg-white border border-neutral-200 flex items-center justify-center group-hover:border-blue-500 transition-colors shadow-sm">
                  <span className="text-sm font-bold text-blue-650">{item.step}</span>
                </div>
                <h4 className="text-sm font-bold text-neutral-900">{item.title}</h4>
                <p className="text-sm text-neutral-500 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Chrome Extension Companion Section */}
      <section className="py-24 px-6 max-w-[1000px] mx-auto z-10 relative border-t border-neutral-100" id="chrome-extension">
        <div className="grid lg:grid-cols-12 gap-12 items-center">
          {/* Left Column: Image/Mockup of the Extension */}
          <div className="lg:col-span-5 order-last lg:order-first">
            <div className="w-full max-w-[320px] mx-auto bg-zinc-950 rounded-2xl p-5 shadow-[0_20px_50px_rgba(0,0,0,0.25)] border border-zinc-800/80 font-sans text-zinc-200 space-y-4">
              {/* Header */}
              <div className="flex items-center justify-between pb-2.5 border-b border-zinc-900">
                <div className="flex items-center gap-1.5">
                  <div className="w-5 h-5 rounded-md bg-zinc-900 border border-zinc-800 flex items-center justify-center">
                    <img alt="logo" width="14" height="14" loading="lazy" decoding="async" className="w-3.5 h-3.5 object-contain" src={logo} />
                  </div>
                  <span className="text-xs font-bold text-zinc-100 tracking-tight">Outreach AI</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-[8px] text-emerald-400 font-bold uppercase tracking-wider">Syncing</span>
                </div>
              </div>

              {/* Status Header */}
              <div className="p-2 bg-emerald-500/10 border border-emerald-500/20 rounded-lg flex items-center justify-between">
                <span className="text-[10px] font-bold text-emerald-400">AUTO-SYNC ACTIVE</span>
                <span className="text-[8px] text-zinc-555">verifying...</span>
              </div>

              {/* Mock Synced List */}
              <div className="space-y-2">
                <div className="text-[9px] font-semibold text-zinc-500 uppercase tracking-wider">Synced Contacts</div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between p-2 rounded bg-zinc-900/50 border border-zinc-900">
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                      <span className="text-[10px] truncate max-w-[120px] text-zinc-200">hr@tesla.com</span>
                    </div>
                    <span className="text-[8px] px-1 py-0.5 bg-blue-900/30 text-blue-400 rounded">Recruiter</span>
                  </div>
                  <div className="flex items-center justify-between p-2 rounded bg-zinc-900/50 border border-zinc-900">
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                      <span className="text-[10px] truncate max-w-[120px] text-zinc-200">recruiting@google.com</span>
                    </div>
                    <span className="text-[8px] px-1 py-0.5 bg-blue-900/30 text-blue-400 rounded">Recruiter</span>
                  </div>
                </div>
              </div>

              {/* Target Campaign Notice */}
              <div className="p-2.5 bg-zinc-900/80 border border-zinc-900 rounded-lg space-y-1">
                <div className="text-[9px] text-zinc-500">TARGET CAMPAIGN</div>
                <div className="text-[11px] font-bold text-zinc-200">US Software Engineers</div>
              </div>
            </div>
          </div>

          {/* Right Column: Copy/Details */}
          <div className="lg:col-span-7 space-y-6 text-left">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-50 border border-blue-100 text-blue-600 text-sm font-mono font-bold tracking-widest uppercase">
              <span>Companion Tool</span>
            </div>

            <h2 className="text-3xl md:text-4xl font-black tracking-tight text-neutral-900 leading-tight">
              Zero-Click Leads Extractor <br/>
              Chrome Extension
            </h2>

            <p className="text-sm text-neutral-500 leading-relaxed">
              Extract business email addresses instantly and directly from the websites you visit. No copy-pasting, no tab-switching. The companion Chrome Extension automatically parses webpages for potential leads in the background and syncs them directly to your Outreach campaigns.
            </p>

            {/* Combo synergy box */}
            <div className="bg-[#f0f6ff] border border-blue-100 rounded-2xl p-4.5 space-y-3">
              <h4 className="text-xs font-bold text-blue-700 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                The Ultimate Career Outreach Combo
              </h4>
              <p className="text-xs text-neutral-600 leading-relaxed">
                By combining the **Chrome Extension** (the Extractor) with **Outreach AI** (the Brain), you get an integrated recruiter contact and career outreach pipeline:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-neutral-900 block uppercase tracking-wider">1. The Extension Finds</span>
                  <span className="text-xs text-neutral-500 block leading-relaxed">Saves contacts in the background as you browse recruiter profiles and corporate sites. No manual work.</span>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-neutral-900 block uppercase tracking-wider">2. The Dashboard Delivers</span>
                  <span className="text-xs text-neutral-500 block leading-relaxed">Automatically drafts personalized application emails matching your resume using AI, and sends them via Gmail.</span>
                </div>
              </div>
            </div>

            <div className="space-y-4 pt-2">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center flex-shrink-0 text-blue-600">
                  <Check className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-neutral-900">Background Auto-Scan & Sync</h4>
                  <p className="text-xs text-neutral-500 mt-0.5">Simply browse recruiter profiles or company sites. Emails are captured and synced instantly behind the scenes.</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center flex-shrink-0 text-blue-600">
                  <Check className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-neutral-900">Secure JWT Access</h4>
                  <p className="text-xs text-neutral-500 mt-0.5">Authenticate securely using your personal access token. No Google passwords or sensitive data required.</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center flex-shrink-0 text-blue-600">
                  <Check className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-neutral-900">Custom Campaign Mapping</h4>
                  <p className="text-xs text-neutral-500 mt-0.5">Map auto-scanned contacts to specific email outreach campaigns directly from the active tab.</p>
                </div>
              </div>
            </div>

            <div className="pt-4">
              <a 
                href="https://chromewebstore.google.com/detail/outreach-ai-%E2%80%94-email-extra/lghahidlejpibjojgiokdghjjpmkhcnc"
                target="_blank"
                rel="noreferrer"
                onClick={() => trackExtensionInstallClick('landing_companion_section')}
                className="inline-flex items-center gap-2 px-6 py-3 bg-black hover:bg-blue-700 text-white font-bold rounded-xl text-sm transition-all shadow-md shadow-blue-500/10 hover:scale-[1.02] cursor-pointer"
              >
                Install Chrome Extension <ArrowUpRight className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* UPCOMING FEATURE: ROLE-BASED CONTACT PACKS */}
      <section className="py-20 px-6 max-w-[1000px] mx-auto z-10 relative">
        <div className="bg-[#f8faff] border border-neutral-200/60 rounded-3xl p-8 md:p-12 space-y-10 shadow-xs">
          
          {/* Header */}
          <div className="text-center space-y-3 max-w-2xl mx-auto">
            {/* <span className="text-sm font-mono tracking-widest text-[#2563eb] uppercase font-bold">Upcoming Feature</span> */}
            <h2 className="text-3xl font-black tracking-tight text-neutral-900">
              Role-Based Contact Packs
            </h2>
            <p className="text-sm text-neutral-500 leading-relaxed">
              Spend less time searching for email addresses. Now you can able to browse verified contact lists by job role and import them straight into your campaigns with a single click.
            </p>
          </div>

          {/* Role Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            
            <div className="bg-white border border-neutral-200/80 rounded-2xl p-5 space-y-3 shadow-2xs hover:border-blue-400/40 transition-all hover:scale-[1.01] flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-sm">
                    💼
                  </div>
                  <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-full">
                    B2B Prospecting
                  </span>
                </div>
                <div>
                  <h4 className="text-sm font-bold text-neutral-900">Founders &amp; CEOs</h4>
                  <p className="text-xs text-neutral-500 mt-1 leading-relaxed">
                    Decision makers at tech startups, SMBs, and high-growth companies.
                  </p>
                </div>
              </div>
              <button
                onClick={() => handleOpenWaitlist('Founders & CEOs')}
                className="w-full py-2 bg-white hover:bg-slate-900 text-slate-900 hover:text-white border border-slate-900 font-bold rounded-xl text-xs transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-2xs"
              >
                <span>Get Data Access</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="bg-white border border-neutral-200/80 rounded-2xl p-5 space-y-3 shadow-2xs hover:border-blue-400/40 transition-all hover:scale-[1.01] flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold text-sm">
                    💻
                  </div>
                  <span className="text-[10px] font-bold text-purple-600 bg-purple-50 px-2.5 py-0.5 rounded-full">
                    Engineering
                  </span>
                </div>
                <div>
                  <h4 className="text-sm font-bold text-neutral-900">Tech Leads &amp; CTOs</h4>
                  <p className="text-xs text-neutral-500 mt-1 leading-relaxed">
                    Engineering VPs, Lead Architects, and IT decision makers.
                  </p>
                </div>
              </div>
              <button
                onClick={() => handleOpenWaitlist('Tech Leads & CTOs')}
                className="w-full py-2 bg-white hover:bg-slate-900 text-slate-900 hover:text-white border border-slate-900 font-bold rounded-xl text-xs transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-2xs"
              >
                <span>Get Data Access</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="bg-white border border-neutral-200/80 rounded-2xl p-5 space-y-3 shadow-2xs hover:border-blue-400/40 transition-all hover:scale-[1.01] flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold text-sm">
                    📣
                  </div>
                  <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full">
                    Growth &amp; Sales
                  </span>
                </div>
                <div>
                  <h4 className="text-sm font-bold text-neutral-900">Marketing Directors</h4>
                  <p className="text-xs text-neutral-500 mt-1 leading-relaxed">
                    CMOs, VP Marketing, Agency Buyers, and Brand Managers.
                  </p>
                </div>
              </div>
              <button
                onClick={() => handleOpenWaitlist('Marketing Directors')}
                className="w-full py-2 bg-white hover:bg-slate-900 text-slate-900 hover:text-white border border-slate-900 font-bold rounded-xl text-xs transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-2xs"
              >
                <span>Get Data Access</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="bg-white border border-neutral-200/80 rounded-2xl p-5 space-y-3 shadow-2xs hover:border-blue-400/40 transition-all hover:scale-[1.01] flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold text-sm">
                    🤝
                  </div>
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                    Career Outreach
                  </span>
                </div>
                <div>
                  <h4 className="text-sm font-bold text-neutral-900">HR &amp; Recruiters</h4>
                  <p className="text-xs text-neutral-500 mt-1 leading-relaxed">
                    Heads of People, Senior Recruiters, and Talent Acquisition Leads.
                  </p>
                </div>
              </div>
              <button
                onClick={() => handleOpenWaitlist('HR & Recruiters')}
                className="w-full py-2 bg-white hover:bg-slate-900 text-slate-900 hover:text-white border border-slate-900 font-bold rounded-xl text-xs transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-2xs"
              >
                <span>Get Data Access</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

          </div>

          {/* Bottom Callout banner */}
          <div className="p-4 bg-white border border-neutral-200/80 rounded-2xl text-center text-xs text-neutral-600 font-medium flex flex-col sm:flex-row items-center justify-between gap-4 shadow-2xs">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
              <span>Contact packs will integrate directly into your Outreach AI campaign dashboard.</span>
            </div>
            <button
              onClick={() => handleOpenWaitlist('All Roles')}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs transition-all cursor-pointer shadow-xs shrink-0"
            >
              Get Access to Data
            </button>
          </div>

        </div>
      </section>

      {/* Trust & Security details panel */}
      <section className="py-24 px-6 max-w-[1000px] mx-auto z-10 relative">
        <div className="rounded-3xl p-8 bg-[#f8faff] border border-neutral-200/60 text-center space-y-8 shadow-sm">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-blue-55">
            <Lock className="w-6 h-6 text-blue-600" />
          </div>
          <h2 className="text-2xl font-black tracking-tight text-neutral-900">Security is Our Foundation</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left pt-4">
            <div className="p-5 rounded-2xl bg-white border border-neutral-200/60 space-y-2 shadow-sm">
              <h5 className="text-sm font-bold text-neutral-900">Google OAuth Only</h5>
              <p className="text-sm text-neutral-500 leading-relaxed">
                We authenticate securely through Google. We never ask for or save your Gmail password.
              </p>
            </div>
            <div className="p-5 rounded-2xl bg-white border border-neutral-200/60 space-y-2 shadow-sm">
              <h5 className="text-sm font-bold text-neutral-900">Natural Safety Delays</h5>
              <p className="text-sm text-neutral-500 leading-relaxed">
                Outbound emails are delayed dynamically (1-3 minutes) to ensure natural pacing score.
              </p>
            </div>
            <div className="p-5 rounded-2xl bg-white border border-neutral-200/60 space-y-2 shadow-sm">
              <h5 className="text-sm font-bold text-neutral-900">Private Data Vault</h5>
              <p className="text-sm text-neutral-500 leading-relaxed">
                Your data belongs to you. We never train public large language models on your resumes.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Options Section */}
      <section className="py-24 px-6 max-w-[1000px] mx-auto z-10 relative" id="pricing">
        <div className="text-center mb-16 space-y-3">
          <span className="text-sm font-mono tracking-widest text-[#2563eb] uppercase font-bold">Licensing</span>
          <h2 className="text-3xl font-black tracking-tight text-neutral-900">
            Simple, Growth-Focused Pricing
          </h2>
          <p className="text-sm text-neutral-500 max-w-xl mx-auto leading-relaxed">
            Scale your outreach at the pace you need with our simple, transparent licensing.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
          {/* Plan 1: Monthly */}
          <div className="rounded-2xl p-6 bg-white border border-neutral-200/80 hover:border-neutral-300 transition-all duration-300 flex flex-col justify-between min-h-[280px] hover:scale-[1.02] hover:shadow-lg">
            <div className="space-y-4">
              <span className="text-sm font-mono tracking-widest text-neutral-400 uppercase block font-bold">Monthly Plan</span>
              <div className="flex items-baseline gap-1">
                <span className="text-3xl font-black text-neutral-900">₹299</span>
                <span className="text-sm text-neutral-400 font-semibold">/month</span>
              </div>
              <ul className="space-y-3 pt-2 text-sm text-neutral-500">
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-blue-500" /> Unlimited AI Drafts</li>
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-blue-500" /> Gmail OAuth Integration</li>
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-blue-500" /> Outbox Review Queue</li>
              </ul>
            </div>
            <button 
              onClick={() => handleStartPurchase('monthly' as any)}
              className="mt-6 w-full py-3 rounded-xl border border-neutral-300 hover:bg-neutral-900 hover:text-white text-sm font-bold text-neutral-800 transition-colors cursor-pointer"
            >
              Start Monthly
            </button>
          </div>

          {/* Plan 2: 6-Month */}
          <div className="rounded-2xl p-6 bg-blue-50/50 border border-blue-300 hover:border-blue-400 transition-all duration-300 flex flex-col justify-between min-h-[280px] relative hover:scale-[1.02] hover:shadow-lg ring-2 ring-blue-500/30">
            <div className="absolute top-0 right-4 translate-y-[-50%] bg-blue-600 text-white font-bold text-xs font-mono px-3 py-1 rounded-full uppercase tracking-wider shadow-xs">
              MOST POPULAR
            </div>
            <div className="space-y-4 pt-1">
              <span className="text-sm font-mono tracking-widest text-blue-600 uppercase block font-bold">6-Month Plan</span>
              <div className="flex items-baseline gap-1">
                <span className="text-3xl font-black text-neutral-900">₹1,599</span>
                <span className="text-sm text-neutral-555 font-semibold">/6 months</span>
              </div>
              <ul className="space-y-3 pt-2 text-sm text-neutral-600">
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-blue-600" /> Everything in Monthly</li>
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-blue-600" /> Save 11% semi-annually</li>
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-blue-600" /> Priority email queueing</li>
              </ul>
            </div>
            <button 
              onClick={() => handleStartPurchase('six_months' as any)}
              className="mt-6 w-full py-3 rounded-xl bg-blue-600 text-white text-sm font-bold hover:bg-blue-700 transition-all cursor-pointer shadow-md shadow-blue-500/10"
            >
              Select 6-Month Plan
            </button>
          </div>

          {/* Plan 3: Yearly */}
          <div className="rounded-2xl p-6 bg-white border border-neutral-200/80 hover:border-neutral-300 transition-all duration-300 flex flex-col justify-between min-h-[280px] hover:scale-[1.02] hover:shadow-lg">
            <div className="space-y-4">
              <span className="text-sm font-mono tracking-widest text-neutral-400 uppercase block font-bold">Yearly Plan</span>
              <div className="flex items-baseline gap-1">
                <span className="text-3xl font-black text-neutral-900">₹2,999</span>
                <span className="text-sm text-neutral-400 font-semibold">/year</span>
              </div>
              <ul className="space-y-3 pt-2 text-sm text-neutral-500">
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-blue-500" /> Full 12 months access</li>
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-blue-500" /> Maximum annual savings</li>
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-blue-500" /> Priority features &amp; support</li>
              </ul>
            </div>
            <button 
              onClick={() => handleStartPurchase('yearly' as any)}
              className="mt-6 w-full py-3 rounded-xl border border-neutral-300 hover:bg-neutral-900 hover:text-white text-sm font-bold text-neutral-800 transition-colors cursor-pointer"
            >
              Select Yearly Plan
            </button>
          </div>

        </div>
      </section>

      {/* Accordion FAQ Section */}
      <section className="py-24 px-6 max-w-[800px] mx-auto z-10 relative" id="faq">
        <h2 className="text-2xl font-black tracking-tight text-center text-neutral-900 mb-12">
          Frequently Asked Questions
        </h2>
        <div className="space-y-4">
          {[
            {
              q: 'Is it safe to connect my Gmail?',
              a: 'Yes. We use Google’s official OAuth 2.0 protocol. This means we never see your password, and you can revoke access at any time through your Google Account settings.'
            },
            {
              q: 'How does the AI personalize my emails?',
              a: 'Our AI analyzes the specific requirements and keywords in the job description and cross-references them with the skills and experiences in your resume to create a unique value proposition for each role.'
            },
            {
              q: 'Can I edit the drafts before sending?',
              a: 'Absolutely. We encourage you to review every draft. You can make manual edits within our interface before hitting the send button.'
            }
          ].map((faq, idx) => {
            const isOpen = activeFaq === idx;
            return (
              <div 
                key={idx} 
                className="rounded-2xl border border-neutral-200/60 bg-[#f8faff] overflow-hidden transition-all duration-300"
              >
                <button
                  onClick={() => toggleFaq(idx)}
                  className="w-full px-5 py-4 flex justify-between items-center text-left text-sm font-bold text-neutral-800 transition-colors hover:text-black cursor-pointer"
                >
                  <span>{faq.q}</span>
                  <ChevronDown className={`w-4 h-4 text-neutral-400 transition-transform duration-300 ${isOpen ? 'rotate-180 text-blue-650' : ''}`} />
                </button>
                
                <div 
                  className={`transition-all duration-300 overflow-hidden ${
                    isOpen ? 'max-h-40 border-t border-neutral-200/60' : 'max-h-0'
                  }`}
                >
                  <p className="px-5 py-4 text-sm text-neutral-505 leading-relaxed bg-white">
                    {faq.a}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* About Section */}
      <section className="py-16 px-6 max-w-[1000px] mx-auto z-10 relative border-t border-neutral-100" id="about">
        <div className="text-center space-y-4 max-w-2xl mx-auto mb-12">
          <h2 className="text-2xl font-black tracking-tight text-neutral-900">About Outreach AI</h2>
          <p className="text-sm text-neutral-505 leading-relaxed">
            Outreach AI helps job seekers automate personalized application emails using secure Google OAuth, AI-assisted drafting, and Gmail integration while keeping users in complete control of every email sent.
          </p>
        </div>

        {/* Security & Google Integration Disclosures */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
          <div className="p-5 bg-blue-50/40 border border-blue-100/50 rounded-2xl space-y-2.5">
            <h3 className="text-xs font-bold text-neutral-850 uppercase tracking-wider">Why connect your Google account?</h3>
            <p className="text-xs text-neutral-500 leading-relaxed">
              Outreach AI uses Gmail authorization only to create, review, and send job application emails on your behalf after your approval. We never ask for your Gmail password and you can disconnect your account at any time.
            </p>
          </div>

          <div className="p-5 bg-emerald-50/40 border border-emerald-100/50 rounded-2xl space-y-2.5">
            <h3 className="text-xs font-bold text-neutral-850 uppercase tracking-wider">You stay in control</h3>
            <ul className="text-xs text-neutral-550 space-y-1 list-disc pl-4 leading-relaxed">
              <li>Review every email before sending</li>
              <li>Disconnect Google anytime</li>
              <li>Delete your account and data anytime</li>
              <li>Emails are sent only from your Gmail account</li>
            </ul>
          </div>

          <div className="p-5 bg-neutral-50 border border-neutral-200/60 rounded-2xl space-y-2.5">
            <h3 className="text-xs font-bold text-neutral-850 uppercase tracking-wider">Data Usage</h3>
            <p className="text-xs text-neutral-500 leading-relaxed">
              We only request the permissions necessary to send emails you create inside Outreach AI. We do not read unrelated Gmail messages or sell your data.
            </p>
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section className="pb-16 px-6 max-w-[800px] mx-auto z-10 relative text-center space-y-4 border-t border-neutral-100 pt-16" id="contact">
        <h2 className="text-2xl font-black tracking-tight text-neutral-900">Questions or Support?</h2>
        <p className="text-sm text-neutral-505 leading-relaxed max-w-md mx-auto">
          Need help setting up your integrations, or have questions about how Outreach AI works? Get in touch:
        </p>
        <div className="flex flex-wrap justify-center gap-6 pt-2">
          <div className="bg-[#f8faff] border border-neutral-200/60 p-4.5 rounded-2xl min-w-[220px] space-y-1">
            <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block">Email Support</span>
            <a href="mailto:adityakumar07024@gmail.com" className="text-sm font-bold text-blue-600 hover:underline">adityakumar07024@gmail.com</a>
          </div>
        </div>
      </section>

      {/* CTA Bottom Banner */}
      <section className="py-24 px-6 max-w-[1000px] mx-auto text-center z-10 relative">
        <div className="rounded-3xl p-12 bg-[#70a6ff] bg-[linear-gradient(to_right,rgba(255,255,255,0.15)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.15)_1px,transparent_1px)] [background-size:40px_40px] shadow-md relative overflow-hidden space-y-6">
          <div className="absolute -bottom-20 -left-20 w-64 h-64 bg-white/10 blur-[100px] rounded-full pointer-events-none" />
          
          <h2 className="text-3xl md:text-5xl font-black leading-tight text-white">
            Stop searching. <br/>
            <span className="text-blue-105">Start landing.</span>
          </h2>
          
          <button 
            onClick={handleSignIn}
            className="bg-black text-white hover:bg-neutral-900 font-bold px-8 py-3.5 rounded-full hover:scale-95 transition-all shadow-xl shadow-black/10 inline-flex items-center gap-2 cursor-pointer text-sm"
          >
            Get Started with Clerk Auth
          </button>
        </div>
      </section>

      {/* Simulated Razorpay Verification sandbox modal */}
      {showMockPaymentModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm border border-neutral-200 bg-white rounded-2xl p-6 space-y-4 shadow-2xl relative text-neutral-800">
            <div className="absolute top-0 left-0 right-0 h-[2px] bg-blue-500 rounded-t-xl" />
            <h3 className="text-sm font-bold text-neutral-850 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-blue-600 animate-pulse" />
              Payment Sandbox Simulation
            </h3>
            <p className="text-xs text-neutral-500 leading-relaxed">
              No Razorpay keys are detected in settings. Triggering a simulated sandbox licensing order:
            </p>
            <div className="bg-[#f8faff] border border-neutral-200 p-3.5 rounded-xl text-sm text-neutral-550 font-mono space-y-1">
              <div>Order ID: <span className="text-neutral-800">{mockOrderId}</span></div>
              <div>Plan Selected: <span className="text-blue-600 uppercase font-bold">{selectedPlan}</span></div>
              <div>Total Cost: <span className="text-emerald-600">₹{selectedPlan === 'yearly' ? '100.00' : '300.00'}</span></div>
              <div>Gateway: <span className="text-blue-500 font-bold">Simulated Razorpay</span></div>
            </div>
            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setShowMockPaymentModal(false)}
                className="w-1/2 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-600 font-semibold rounded-lg text-xs transition-colors cursor-pointer border border-neutral-200"
              >
                Cancel
              </button>
              <button
                onClick={handleVerifyMockPayment}
                disabled={isSubmitting}
                className="w-1/2 py-2 bg-blue-600 hover:bg-blue-750 text-white font-bold rounded-lg text-xs transition-colors shadow-md cursor-pointer"
              >
                Confirm Payment
              </button>
            </div>
          </div>
        </div>
      )}

      {/* INTERACTIVE DATA STORE WAITLIST MODAL */}
      {showWaitlistModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div 
            className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden text-slate-900 relative"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-blue-50 text-blue-600 border border-blue-100 font-bold text-xs">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Request Data Access</h3>
                  <p className="text-[10px] text-slate-500">Contact Pack: <span className="font-bold text-slate-800">{selectedRolePack}</span></p>
                </div>
              </div>
              <button
                onClick={() => setShowWaitlistModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            {!waitlistSubmitted ? (
              <form onSubmit={handleWaitlistSubmit} className="p-6 space-y-4">
                {waitlistError && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs font-medium flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>{waitlistError}</span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Your Email Address *</label>
                  <input
                    type="email"
                    required
                    value={waitlistEmail}
                    onChange={(e) => setWaitlistEmail(e.target.value)}
                    placeholder="name@company.com"
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-slate-900 transition-colors"
                  />
                  {/* <span className="text-[10px] text-slate-500 block mt-1">
                    We will notify you the exact moment the <strong className="text-slate-800">{selectedRolePack}</strong> contact pack is ready for download.
                  </span> */}
                </div>

                <div className="pt-2 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setShowWaitlistModal(false)}
                    className="w-1/2 py-2.5 bg-slate-100 border border-slate-200 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingWaitlist}
                    className="w-1/2 py-2.5 bg-white hover:bg-slate-900 text-slate-900 hover:text-white border border-slate-900 font-bold rounded-xl text-xs transition-all cursor-pointer shadow-xs active:scale-[0.98] flex items-center justify-center gap-2"
                  >
                    {isSubmittingWaitlist ? (
                      <>
                        <div className="w-3.5 h-3.5 rounded-full border-2 border-slate-900/30 border-t-slate-900 animate-spin" />
                        Submitting...
                      </>
                    ) : (
                      'Get Access'
                    )}
                  </button>
                </div>
              </form>
            ) : (
              /* Success View */
              <div className="p-6 text-center space-y-4 animate-in fade-in duration-200">
                <div className="w-12 h-12 rounded-full bg-emerald-100 border border-emerald-200 text-emerald-700 flex items-center justify-center mx-auto shadow-xs">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-extrabold text-slate-900">Spot Reserved on Priority List!</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Thanks for your interest in <span className="font-bold text-slate-900">{selectedRolePack}</span> contact data!
                  </p>
                </div>

                <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 font-medium leading-relaxed">
                  ⏳ <strong>Coming Soon!</strong> This contact pack is currently being compiled &amp; verified. We will email <strong>{waitlistEmail}</strong> the moment it drops!
                </div>

                <button
                  onClick={() => setShowWaitlistModal(false)}
                  className="px-6 py-2.5 bg-white hover:bg-slate-900 text-slate-900 hover:text-white border border-slate-900 font-bold rounded-xl text-xs transition-all cursor-pointer shadow-xs"
                >
                  Done
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="w-full py-12 border-t border-neutral-150 bg-[#f8faff]">
        <div className="max-w-[1000px] mx-auto px-6 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <img alt="Outreach AI" width="24" height="24" loading="lazy" decoding="async" className="h-6 w-6 object-contain" src={logo} />
              <span className="text-base font-bold text-neutral-900 tracking-tight">Outreach AI</span>
            </div>
            <p className="text-xs text-neutral-555 leading-relaxed">
              Precision-engineered for growth. Amplifying human potential with intelligent communication.
            </p>
            <p className="text-sm text-neutral-400">© 2026 Outreach AI. All rights reserved.</p>
          </div>
          
          <div className="space-y-3">
            <h5 className="text-xs font-bold text-neutral-900">Product</h5>
            <nav className="flex flex-col gap-1.5 text-xs text-neutral-500" aria-label="Product Links">
              <a className="hover:text-black transition-colors" href="#features">Features</a>
              <a className="hover:text-black transition-colors" href="/pricing">Pricing</a>
              <a className="hover:text-black transition-colors" href="#how-it-works">How it works</a>
              <a className="hover:text-black transition-colors" href="/support" aria-label="Support Help Center">Support</a>
            </nav>
          </div>

          <div className="space-y-3">
            <h5 className="text-xs font-bold text-neutral-900">Legal & Support</h5>
            <nav className="flex flex-col gap-1.5 text-xs text-neutral-500" aria-label="Legal and Support Links">
              <a className="hover:text-black transition-colors" href="/privacy">Privacy Policy</a>
              <a className="hover:text-black transition-colors" href="/terms">Terms of Service</a>
              <a className="hover:text-black transition-colors" href="/support#contact">Contact</a>
              <a className="hover:text-black transition-colors" href="/support">Support</a>
              <a className="hover:text-black transition-colors" href="/privacy#controls">Delete Account</a>
              <a className="hover:text-black transition-colors" href="/privacy#controls">Data Deletion</a>
            </nav>
          </div>

          <div className="space-y-3">
            <h5 className="text-xs font-bold text-neutral-900">Connect</h5>
            <nav className="flex flex-col gap-1.5 text-xs text-neutral-500" aria-label="Developer Links">
              <a className="hover:text-black transition-colors flex items-center gap-1" href="https://aditya07.me" target="_blank" rel="noopener noreferrer">
                Developer aditya07.me
                <ArrowUpRight className="w-3 h-3" />
              </a>
            </nav>
          </div>
        </div>
      </footer>
    </div>
  );
};
