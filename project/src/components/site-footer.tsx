import { HeartPulse, Globe, Mail, Phone } from 'lucide-react';
import { Link } from 'react-router-dom';
import { navigateToPage } from '@/lib/navigate';

export function SiteFooter() {
  return (
    <footer id="site-footer" className="border-t border-slate-200 bg-slate-900 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
          <div>
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-600 text-white">
                <HeartPulse className="h-5 w-5" />
              </div>
              <span className="text-lg font-bold text-white">Global Hospital Pi</span>
            </div>
            <p className="mt-4 text-sm text-slate-400">
              Providing accessible healthcare worldwide through Pi Network payments.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white">Contact</h3>
            <ul className="mt-4 space-y-3 text-sm">
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-sky-400" />
                <span>globalhospital.pi@gmail.com</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-sky-400" />
                <span>+1 (800) 555-0199</span>
              </li>
              <li className="flex items-center gap-2">
                <Globe className="h-4 w-4 text-sky-400" />
                <span>Available in 6 countries</span>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white">Countries</h3>
            <ul className="mt-4 space-y-2 text-sm text-slate-400">
              <li>USA</li>
              <li>India</li>
              <li>Germany</li>
              <li>South Africa</li>
              <li>Japan</li>
              <li>United Kingdom</li>
            </ul>
          </div>
        </div>

        <div className="mt-8 border-t border-slate-800 pt-8 text-center text-sm text-slate-500">
          &copy; {new Date().getFullYear()} Global Hospital Pi. All rights reserved.
          <button
            onClick={() => navigateToPage('ai-doctor')}
            className="mt-2 block w-full text-slate-400 underline-offset-2 hover:text-white hover:underline"
          >
            Terms for AI: Not medical advice
          </button>
          <nav className="mt-3 flex items-center justify-center gap-4 text-slate-400">
            <Link to="/privacy" className="hover:text-white hover:underline underline-offset-2">
              Privacy Policy
            </Link>
            <span aria-hidden="true">•</span>
            <Link to="/terms" className="hover:text-white hover:underline underline-offset-2">
              Terms of Service
            </Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
