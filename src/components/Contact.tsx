import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useInView } from 'react-intersection-observer';
import {
  Mail,
  Linkedin,
  Github,
  MapPin,
  Send,
  CheckCircle,
  AlertCircle,
  Clock
} from 'lucide-react';

interface ContactForm {
  name: string;
  email: string;
  subject: string;
  message: string;
}

const Contact: React.FC = () => {
  const [ref, inView] = useInView({
    triggerOnce: true,
    threshold: 0.1
  });

  const [formData, setFormData] = useState<ContactForm>({
    name: '',
    email: '',
    subject: '',
    message: ''
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] =
    useState<'idle' | 'success' | 'error'>('idle');

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSubmitStatus('idle');

    try {
      const response = await fetch('https://formspree.io/f/xojnenow', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json'
        },
        body: JSON.stringify({
          ...formData,
          _subject: `New contact message from ${formData.name}`
        })
      });

      if (response.ok) {
        setSubmitStatus('success');
        setFormData({
          name: '',
          email: '',
          subject: '',
          message: ''
        });
      } else {
        setSubmitStatus('error');
      }
    } catch {
      setSubmitStatus('error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section
      id="contact"
      className="py-20 relative overflow-hidden bg-slate-100 dark:bg-navy"
    >
      <div className="container mx-auto px-6">
        <motion.div
          ref={ref}
          initial={{ opacity: 0, y: 40 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h2 className="text-4xl font-bold text-slate-900 dark:text-white mb-4">
            Let's <span className="text-gold-dark dark:text-gold-light">Connect</span>
          </h2>
          <p className="text-slate-500 dark:text-[#AAB7C5] max-w-2xl mx-auto">
            Open to strategic conversations around cloud, DevSecOps,
            digital transformation, and technology leadership.
          </p>
        </motion.div>

        <div className="grid lg:grid-cols-2 gap-12">
          {/* FORM */}
          <motion.div
            initial={{ opacity: 0, x: -40 }}
            animate={inView ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            <div className="bg-white dark:bg-navy-light rounded-md p-8 border border-slate-200 dark:border-[#304155]">
              <h3 className="text-xl font-semibold text-slate-900 dark:text-white mb-6">
                Send a Message
              </h3>

              {submitStatus === 'success' && (
                <div className="mb-6 p-4 bg-green-600/20 border border-green-500/30 rounded-md flex items-center space-x-3">
                  <CheckCircle className="text-green-600" size={20} />
                  <span className="text-green-600">
                    Message sent successfully.
                  </span>
                </div>
              )}

              {submitStatus === 'error' && (
                <div className="mb-6 p-4 bg-red-600/20 border border-red-500/30 rounded-md flex items-center space-x-3">
                  <AlertCircle className="text-red-600" size={20} />
                  <span className="text-red-600">
                    Something went wrong. Please try again.
                  </span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Honeypot */}
                <input
                  type="text"
                  name="_gotcha"
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                  style={{ display: 'none' }}
                />

                <input
                  type="text"
                  name="name"
                  required
                  aria-label="Full Name"
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="Full Name"
                  className="w-full px-4 py-3 bg-slate-100 dark:bg-navy border border-slate-200 dark:border-[#304155] rounded-md text-slate-900 dark:text-white dark:placeholder-slate-400 focus:outline-none focus:border-gold"
                />

                <input
                  type="email"
                  name="email"
                  required
                  aria-label="Email Address"
                  value={formData.email}
                  onChange={handleInputChange}
                  placeholder="Email Address"
                  className="w-full px-4 py-3 bg-slate-100 dark:bg-navy border border-slate-200 dark:border-[#304155] rounded-md text-slate-900 dark:text-white dark:placeholder-slate-400 focus:outline-none focus:border-gold"
                />

                <input
                  type="text"
                  name="subject"
                  required
                  aria-label="Subject"
                  value={formData.subject}
                  onChange={handleInputChange}
                  placeholder="Subject"
                  className="w-full px-4 py-3 bg-slate-100 dark:bg-navy border border-slate-200 dark:border-[#304155] rounded-md text-slate-900 dark:text-white dark:placeholder-slate-400 focus:outline-none focus:border-gold"
                />

                <textarea
                  name="message"
                  required
                  rows={5}
                  aria-label="Your Message"
                  value={formData.message}
                  onChange={handleInputChange}
                  placeholder="Your Message"
                  className="w-full px-4 py-3 bg-slate-100 dark:bg-navy border border-slate-200 dark:border-[#304155] rounded-md text-slate-900 dark:text-white dark:placeholder-slate-400 focus:outline-none focus:border-gold resize-none"
                />

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3 bg-navy text-white hover:bg-navy-light dark:bg-gold-light dark:text-navy dark:hover:bg-gold font-semibold rounded-sm tracking-wide disabled:opacity-50 flex items-center justify-center space-x-2 transition-all"
                >
                  {isSubmitting ? (
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white" />
                  ) : (
                    <>
                      <Send size={18} />
                      <span>Send Message</span>
                    </>
                  )}
                </button>
              </form>
            </div>
          </motion.div>

          {/* CONTACT INFO */}
          <motion.div
            initial={{ opacity: 0, x: 40 }}
            animate={inView ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="space-y-6"
          >
            <div className="bg-white dark:bg-navy-light rounded-md p-8 border border-slate-200 dark:border-[#304155]">
              <h3 className="text-xl font-semibold text-slate-900 dark:text-white mb-6">
                Contact Information
              </h3>

              <div className="space-y-4">
                <div className="flex items-center space-x-4">
                  <Mail className="text-gold-dark dark:text-gold-light" size={22} />
                  <a
                    href="mailto:lumban.sopian@msn.com"
                    className="text-gold-dark dark:text-gold-light hover:underline"
                  >
                    lumban.sopian@msn.com
                  </a>
                </div>

                <div className="flex items-center space-x-4">
                  <Linkedin className="text-gold-dark dark:text-gold-light" size={22} />
                  <a
                    href="https://www.linkedin.com/in/lumbans"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-gold-dark dark:text-gold-light hover:underline"
                  >
                    linkedin.com/in/lumbans
                  </a>
                </div>

                <div className="flex items-center space-x-4">
                  <Github className="text-slate-600 dark:text-[#AAB7C5]" size={22} />
                  <a
                    href="https://github.com/lumbans"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-gold-dark dark:text-gold-light hover:underline"
                  >
                    github.com/lumbans
                  </a>
                </div>

                <div className="flex items-center space-x-4">
                  <MapPin className="text-gold-dark dark:text-gold-light" size={22} />
                  <span className="text-slate-500 dark:text-[#AAB7C5]">
                    Tangerang, Indonesia
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-gold/10 border border-gold/30 rounded-md p-6">
              <div className="flex items-center space-x-3 mb-3">
                <Clock className="text-gold-dark dark:text-gold-light" size={20} />
                <span className="text-slate-900 dark:text-white font-medium">
                  Response Time
                </span>
              </div>
              <p className="text-slate-500 dark:text-[#AAB7C5] text-sm">
                Typical response within 24–48 hours.
              </p>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default Contact;
