export default function Footer() {
  return (
    <footer className="border-t border-slate-800 bg-slate-950">
      <div className="max-w-7xl mx-auto px-4 py-10">

        <div className="grid md:grid-cols-3 gap-4 text-sm text-slate-400">

          {/* Brand */}
          <div>
            <h3 className="text-white font-semibold mb-2">
              InterviewAI
            </h3>
            <p className="text-slate-400">
              Practice interviews the way real interviews happen.
            </p>
          </div>

          {/* Links */}
          <div>
            <h4 className="text-white font-medium mb-2">
              Product
            </h4>
            <ul className="space-y-2">
              <li>How it works</li>
              <li>Features</li>
              <li>Interview types</li>
            </ul>
          </div>

          {/* Legal / Meta */}
          <div>
            <h4 className="text-white font-medium mb-2">
              Info
            </h4>
            <ul className="space-y-2">
              <li>Privacy Policy</li>
              <li>Terms of Service</li>
              <li>Contact</li>
            </ul>
          </div>

        </div>

        <div className="mt-10 border-t border-slate-800 pt-6 text-center text-xs text-slate-500">
          © {new Date().getFullYear()} InterviewAI. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
