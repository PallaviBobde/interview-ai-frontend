"use client";

export default function SecurityPage() {
  return (
    <div className="min-h-screen bg-gray-50 py-24 px-4 text-gray-700">
      <div className="max-w-4xl mx-auto bg-white rounded-2xl border border-gray-200 p-10">
        <h1 className="text-4xl font-bold mb-6 text-gray-900">
          Security at TalenHire
        </h1>

        <p className="text-sm text-gray-500 mb-10">
          Last updated: {new Date().toLocaleDateString("en-IN")}
        </p>

        <section className="space-y-6 leading-relaxed text-gray-600">
          <p>
            At <span className="font-semibold text-gray-900">TalenHire</span>,
            security is a core priority. We are committed to protecting recruiter
            and candidate data through strong technical, organizational, and
            operational safeguards.
          </p>

          {/* ---------------- SECTION ---------------- */}

          <div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              1. Data Encryption
            </h2>
            <ul className="list-disc pl-6 space-y-2">
              <li>All data is encrypted in transit using HTTPS (TLS)</li>
              <li>Sensitive data is encrypted at rest where applicable</li>
              <li>Secure key management practices are followed</li>
            </ul>
          </div>

          {/* ---------------- SECTION ---------------- */}

          <div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              2. Authentication & Access Control
            </h2>
            <ul className="list-disc pl-6 space-y-2">
              <li>Secure authentication powered by Supabase</li>
              <li>Role-based access control for recruiters and candidates</li>
              <li>Restricted internal access to production data</li>
            </ul>
          </div>

          {/* ---------------- SECTION ---------------- */}

          <div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              3. Payment Security
            </h2>
            <p>
              All payments are processed securely through Razorpay. TalenHire
              does not store or process card, UPI, or banking credentials on its
              own servers.
            </p>
          </div>

          {/* ---------------- SECTION ---------------- */}

          <div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              4. Interview Data Protection
            </h2>
            <p>
              Interview responses, recordings (if enabled), and AI evaluations
              are accessible only to authorized recruiters associated with the
              interview.
            </p>
            <p className="mt-2">
              We do not share interview data with third parties for marketing or
              advertising purposes.
            </p>
          </div>

          {/* ---------------- SECTION ---------------- */}

          <div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              5. Infrastructure & Hosting
            </h2>
            <p>
              Our infrastructure is hosted on trusted cloud providers that
              follow industry-standard security practices, including network
              isolation, firewalls, and regular security updates.
            </p>
          </div>

          {/* ---------------- SECTION ---------------- */}

          <div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              6. Monitoring & Incident Response
            </h2>
            <ul className="list-disc pl-6 space-y-2">
              <li>Continuous monitoring for suspicious activity</li>
              <li>Restricted logging access to prevent misuse</li>
              <li>Defined internal procedures for handling security incidents</li>
            </ul>
          </div>

          {/* ---------------- SECTION ---------------- */}

          <div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              7. Responsible Usage
            </h2>
            <p>
              Users are responsible for maintaining the confidentiality of
              their login credentials and ensuring appropriate use of interview
              links and reports.
            </p>
          </div>

          {/* ---------------- SECTION ---------------- */}

          <div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              8. Security Updates
            </h2>
            <p>
              We regularly review and update our security practices to align
              with evolving threats and industry standards.
            </p>
          </div>

          {/* ---------------- SECTION ---------------- */}

          <div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              9. Report a Security Issue
            </h2>
            <p>
              If you believe you have discovered a security vulnerability or
              issue, please report it responsibly to:
            </p>
            <p className="mt-2 font-medium text-gray-900">
              security@talenhire.com
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
