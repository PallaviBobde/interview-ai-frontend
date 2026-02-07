"use client";

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-gray-50 py-24 px-4 text-gray-700">
      <div className="max-w-4xl mx-auto bg-white rounded-2xl border border-gray-200 p-10">
        <h1 className="text-4xl font-bold mb-6 text-gray-900">
          Privacy Policy
        </h1>

        <p className="text-sm text-gray-500 mb-10">
          Last updated: {new Date().toLocaleDateString("en-IN")}
        </p>

        <section className="space-y-6 text-gray-600 leading-relaxed">
          <p>
            At <span className="font-semibold text-gray-900">TalenHire</span>,
            your privacy is extremely important to us. This Privacy Policy
            explains how we collect, use, store, and protect your information
            when you use our AI interview platform.
          </p>

          {/* ---------------- SECTION ---------------- */}

          <div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              1. Information We Collect
            </h2>
            <ul className="list-disc pl-6 space-y-2">
              <li>
                Account information such as name, email address, and role
                (recruiter or candidate)
              </li>
              <li>
                Interview data including responses, recordings (if enabled),
                and AI-generated evaluations
              </li>
              <li>
                Usage data such as interview credits used and platform activity
              </li>
              <li>
                Payment-related details (processed securely via Razorpay – we
                do not store card or UPI details)
              </li>
            </ul>
          </div>

          {/* ---------------- SECTION ---------------- */}

          <div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              2. How We Use Your Information
            </h2>
            <ul className="list-disc pl-6 space-y-2">
              <li>To conduct and evaluate AI-powered interviews</li>
              <li>To generate interview reports and insights</li>
              <li>To manage interview credits and payments</li>
              <li>To improve platform performance and user experience</li>
              <li>To provide support and important service updates</li>
            </ul>
          </div>

          {/* ---------------- SECTION ---------------- */}

          <div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              3. AI & Interview Data
            </h2>
            <p>
              Interview responses and evaluations are processed using AI
              systems to generate insights. These are used strictly for
              assessment purposes requested by recruiters.
            </p>
            <p className="mt-2">
              We do <span className="font-semibold">not</span> sell, rent, or
              share interview data with third parties for advertising or
              marketing.
            </p>
          </div>

          {/* ---------------- SECTION ---------------- */}

          <div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              4. Data Storage & Security
            </h2>
            <p>
              All user data is securely stored using industry-standard security
              practices. We use trusted infrastructure providers and apply
              access controls to prevent unauthorized access.
            </p>
          </div>

          {/* ---------------- SECTION ---------------- */}

          <div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              5. Payments
            </h2>
            <p>
              Payments are processed securely through Razorpay. We do not store
              your card, UPI, or banking information on our servers.
            </p>
          </div>

          {/* ---------------- SECTION ---------------- */}

          <div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              6. Cookies & Analytics
            </h2>
            <p>
              We may use cookies or similar technologies to maintain sessions,
              analyze usage patterns, and improve platform functionality.
            </p>
          </div>

          {/* ---------------- SECTION ---------------- */}

          <div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              7. Data Retention
            </h2>
            <p>
              We retain user data only for as long as necessary to provide our
              services or comply with legal obligations. Recruiters control
              access to interview results they generate.
            </p>
          </div>

          {/* ---------------- SECTION ---------------- */}

          <div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              8. Your Rights
            </h2>
            <ul className="list-disc pl-6 space-y-2">
              <li>Access or update your personal information</li>
              <li>Request deletion of your account and data</li>
              <li>Withdraw consent where applicable</li>
            </ul>
          </div>

          {/* ---------------- SECTION ---------------- */}

          <div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              9. Changes to This Policy
            </h2>
            <p>
              We may update this Privacy Policy from time to time. Any changes
              will be reflected on this page with an updated revision date.
            </p>
          </div>

          {/* ---------------- SECTION ---------------- */}

          <div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              10. Contact Us
            </h2>
            <p>
              If you have any questions or concerns about this Privacy Policy,
              please contact us at:
            </p>
            <p className="mt-2 font-medium text-gray-900">
              support@talenhire.com
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
