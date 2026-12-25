import { useState } from 'react';
import {
  Mail,
  Clock,
  MapPin,
  CheckCircle2,
  AlertTriangle,
  Copy,
  Check,
  ExternalLink,
} from 'lucide-react';
import { SITE_CONFIG, toCanonicalUrl } from '../config/site';
import { SeoHead } from '../components/SeoHead';
import { Breadcrumbs } from '../components/Breadcrumbs';

export default function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const breadcrumbs = [
    { name: 'Home', path: '/' },
    { name: 'Contact', path: '/contact' },
  ];

  const buildMailtoUrl = () => {
    const subject = `AJN PDF Contact from ${name.trim()}`;
    const body = `Name: ${name.trim()}\nEmail: ${email.trim()}\n\n${message.trim()}`;
    return `mailto:${SITE_CONFIG.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  const buildGmailComposeUrl = () => {
    const subject = name.trim()
      ? `AJN PDF Contact from ${name.trim()}`
      : 'AJN PDF Support & Feedback';
    const body =
      name.trim() || email.trim() || message.trim()
        ? `Name: ${name.trim()}\nEmail: ${email.trim()}\n\n${message.trim()}`
        : '';
    return `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(SITE_CONFIG.email)}&su=${encodeURIComponent(subject)}${body ? `&body=${encodeURIComponent(body)}` : ''}`;
  };

  const handleCopyEmail = async () => {
    if (typeof navigator === 'undefined' || !navigator.clipboard) {
      return;
    }
    try {
      await navigator.clipboard.writeText(SITE_CONFIG.email);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      // Clipboard permission denied
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    // Honeypot bot check: silently acknowledge without triggering email client
    if (honeypot.trim() !== '') {
      setSubmitted(true);
      return;
    }

    if (name.trim().length < 2) {
      setFormError('Please enter your name (at least 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFormError('Please enter a valid email address.');
      return;
    }
    if (message.trim().length < 20) {
      setFormError('Please enter a message of at least 20 characters.');
      return;
    }

    const mailtoUrl = buildMailtoUrl();
    setSubmitted(true);

    // Open mailto: handler as fallback without using window.open
    const link = document.createElement('a');
    link.href = mailtoUrl;
    link.click();
  };

  const contactSchema = {
    '@context': 'https://schema.org',
    '@type': 'ContactPage',
    name: `Contact ${SITE_CONFIG.name}`,
    url: toCanonicalUrl('/contact'),
    description:
      'Contact AJN PDF for support, bug reports, editorial corrections, or privacy questions.',
  };

  return (
    <>
      <SeoHead
        title="Contact AJN PDF – Support & Feedback"
        description="Contact AJN PDF for help with a PDF tool, bug reports, privacy questions or editorial corrections. We usually reply within two business days."
        path="/contact"
        breadcrumbs={breadcrumbs}
        jsonLd={contactSchema}
      />

      <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-6 pb-12">
        <Breadcrumbs items={breadcrumbs} />

        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-gray-900 mb-3">
          Contact Us
        </h1>
        <p className="text-base text-gray-600 mb-8">
          Questions about privacy, feedback on a tool, or a PDF issue to report? Send a note below
          or email directly at{' '}
          <a
            href={`mailto:${SITE_CONFIG.email}`}
            className="text-brand font-semibold hover:underline"
          >
            {SITE_CONFIG.email}
          </a>
          .
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-brand-tint text-brand-hover flex items-center justify-center shrink-0">
              <Mail className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-1">
                <h2 className="text-sm font-semibold text-gray-900">Email address</h2>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  aria-label="Copy email address"
                  title="Copy email address"
                  className="p-1 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
                >
                  {copiedEmail ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                </button>
              </div>
              <a
                href={`mailto:${SITE_CONFIG.email}`}
                className="text-sm text-brand font-medium hover:underline break-all block"
              >
                {SITE_CONFIG.email}
              </a>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-brand-tint text-brand-hover flex items-center justify-center shrink-0">
              <MapPin className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-gray-900">Location</h2>
              <p className="text-sm text-gray-600">
                {SITE_CONFIG.ownerName} · {SITE_CONFIG.ownerLocation}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-brand-tint text-brand-hover flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-gray-900">Expected response time</h2>
              <p className="text-sm text-gray-600">
                We usually reply within 2 business days. Premium members get priority: email from the
                Google account you signed in with and put “Premium” in the subject.
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 sm:p-8">
          {submitted ? (
            <div className="py-6 text-center rounded-xl bg-emerald-50/60 border border-emerald-200 px-4">
              <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto mb-3" aria-hidden="true" />
              <h2 className="text-xl font-bold text-gray-900 mb-2">
                Thanks for reaching out{name.trim() ? `, ${name.trim()}` : ''}!
              </h2>
              <p className="text-sm text-gray-600 max-w-md mx-auto mb-6 leading-relaxed">
                Your message is ready and addressed to{' '}
                <span className="font-medium text-gray-900">{SITE_CONFIG.email}</span>. You can send
                it using your default email app or open it directly in Gmail below. We usually reply
                within 2 business days.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <a
                  href={buildMailtoUrl()}
                  className="min-h-[44px] inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-brand text-white text-sm font-medium hover:bg-brand-hover active:bg-brand-pressed transition-colors"
                >
                  Open email app
                </a>
                <a
                  href={buildGmailComposeUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl border border-gray-200 bg-white text-sm font-medium text-gray-800 hover:bg-gray-50 transition-colors"
                >
                  <span>Compose in Gmail</span>
                  <ExternalLink className="w-4 h-4 text-gray-500" aria-hidden="true" />
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(false);
                    setName('');
                    setEmail('');
                    setMessage('');
                  }}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  Send another message
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              {/* Hidden honeypot field to deter automated form spam */}
              <div className="sr-only" aria-hidden="true">
                <label htmlFor="contact-company">Leave this field empty</label>
                <input
                  id="contact-company"
                  name="company"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                />
              </div>

              {formError && (
                <div
                  role="alert"
                  className="rounded-xl bg-error-bg border border-error-border px-4 py-3 text-sm text-error-text flex items-start gap-2.5"
                >
                  <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="font-semibold">Something went wrong</p>
                    <p className="mt-0.5">{formError}</p>
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="contact-name" className="block text-sm font-medium text-gray-900 mb-1.5">
                  Name
                </label>
                <input
                  id="contact-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-gray-300 text-sm"
                />
              </div>

              <div>
                <label htmlFor="contact-email" className="block text-sm font-medium text-gray-900 mb-1.5">
                  Email
                </label>
                <input
                  id="contact-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-gray-300 text-sm"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="contact-message"
                    className="block text-sm font-medium text-gray-900"
                  >
                    Message
                  </label>
                  <span className="text-xs text-gray-500 tabular-nums">
                    {message.trim().length} / 20 min characters
                  </span>
                </div>
                <textarea
                  id="contact-message"
                  rows={5}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tell us what happened or how we can help (at least 20 characters)..."
                  className="w-full px-4 py-3 rounded-xl border border-gray-300 text-sm"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="submit"
                  className="min-h-[48px] px-6 py-3 rounded-xl bg-brand text-white font-semibold text-sm shadow-sm hover:bg-brand-hover active:bg-brand-pressed transition-colors"
                >
                  Open email app
                </button>
                <a
                  href={buildGmailComposeUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[48px] inline-flex items-center gap-1.5 px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 hover:bg-gray-100 text-gray-700 font-medium text-sm transition-colors"
                >
                  <span>Email via Gmail</span>
                  <ExternalLink className="w-4 h-4 text-gray-500" aria-hidden="true" />
                </a>
              </div>
            </form>
          )}
        </div>
      </div>
    </>
  );
}
