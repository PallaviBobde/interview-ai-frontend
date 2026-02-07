"use client";

export default function TermsOfService() {
  return (
    <div className="min-h-screen bg-gray-50 py-24 px-4 text-gray-700">
      <div className="max-w-4xl mx-auto bg-white rounded-2xl border border-gray-200 p-10">
        <h1 className="text-4xl font-bold mb-6 text-gray-900">
          Terms of Service
        </h1>

        <p className="text-sm text-gray-500 mb-10">
          Last updated: {new Date().toLocaleDateString("en-IN")}
        </p>

        <section className="space-y-6 leading-relaxed text-gray-600">
          <p>
            These Terms of Service (&quot;Terms&quot;) govern your access to and use of
            <span className="font-semibold text-gray-900"> TalenHire</span>, an
            AI-powered interview and assessment platform. By accessing or using
            our services, you agree to be bound by these Terms.
          </p>

          {/* ---------------- SECTION ---------------- */}

          <div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              1. Eligibility
            </h2>
            <p>
              You must be at least 18 years old and capable of entering into a
              legally binding agreement to use this platform. By using
              TalenHire, you confirm that you meet these requirements.
            </p>
          </div>

          {/* ---------------- SECTION ---------------- */}

          <div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              2. Account Registration
            </h2>
            <ul className="list-disc pl-6 space-y-2">
              <li>
                You must provide accurate and complete information when
                creating an account.
              </li>
              <li>
                You are responsible for maintaining the confidentiality of
                your login credentials.
              </li>
              <li>
                You are solely responsible for all activities conducted
                through your account.
              </li>
            </ul>
          </div>

          {/* ---------------- SECTION ---------------- */}

          <div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              3. Platform Usage
            </h2>
            <p>
              TalenHire provides AI-powered interview tools to help recruiters
              assess candidates. You agree not to:
            </p>
            <ul className="list-disc pl-6 space-y-2 mt-2">
              <li>Use the platform for unlawful or fraudulent purposes</li>
              <li>
                Attempt to manipulate interview results or AI evaluations
              </li>
              <li>Resell, sublicense, or misuse interview credits</li>
              <li>
                Upload content that violates intellectual property or privacy
                rights
              </li>
            </ul>
          </div>

          {/* ---------------- SECTION ---------------- */}

          <div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              4. Interview Credits & Payments
            </h2>
            <ul className="list-disc pl-6 space-y-2">
              <li>
                One interview conducted equals one interview credit.
              </li>
              <li>
                Credits are prepaid, non-transferable, and non-refundable.
              </li>
              <li>
                Credits do not expire unless explicitly stated otherwise.
              </li>
              <li>
                All payments are processed securely via Razorpay.
              </li>
            </ul>
          </div>

          {/* ---------------- SECTION ---------------- */}

          <div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              5. AI Evaluation Disclaimer
            </h2>
            <p>
              AI-generated interview evaluations are provided as decision-
              support tools only. TalenHire does not guarantee the accuracy,
              completeness, or suitability of AI assessments for hiring
              decisions.
            </p>
            <p className="mt-2">
              Final hiring decisions remain the sole responsibility of the
              recruiter or employer.
            </p>
          </div>

          {/* ---------------- SECTION ---------------- */}

          <div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              6. Candidate Responsibilities
            </h2>
            <p>
              Candidates agree to provide honest responses during interviews
              and not engage in impersonation, cheating, or misuse of the
              platform.
            </p>
          </div>

          {/* ---------------- SECTION ---------------- */}

          <div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              7. Data & Privacy
            </h2>
            <p>
              Your use of the platform is also governed by our Privacy Policy.
              By using TalenHire, you consent to the collection and processing
              of data as described therein.
            </p>
          </div>

          {/* ---------------- SECTION ---------------- */}

          <div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              8. Service Availability
            </h2>
            <p>
              We strive to ensure uninterrupted service, but we do not
              guarantee that the platform will always be available or error-
              free. We may suspend or modify services for maintenance or
              improvements.
            </p>
          </div>

          {/* ---------------- SECTION ---------------- */}

          <div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              9. Termination
            </h2>
            <p>
              We reserve the right to suspend or terminate accounts that
              violate these Terms or misuse the platform, without prior
              notice.
            </p>
          </div>

          {/* ---------------- SECTION ---------------- */}

          <div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              10. Limitation of Liability
            </h2>
            <p>
              To the maximum extent permitted by law, TalenHire shall not be
              liable for any indirect, incidental, or consequential damages
              arising from your use of the platform.
            </p>
          </div>

          {/* ---------------- SECTION ---------------- */}

          <div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              11. Governing Law
            </h2>
            <p>
              These Terms shall be governed and interpreted in accordance with
              the laws of India.
            </p>
          </div>

          {/* ---------------- SECTION ---------------- */}

          <div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              12. Changes to These Terms
            </h2>
            <p>
              We may update these Terms from time to time. Continued use of the
              platform after changes constitutes acceptance of the revised
              Terms.
            </p>
          </div>

          {/* ---------------- SECTION ---------------- */}

          <div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              13. Contact Information
            </h2>
            <p>
              For any questions regarding these Terms, please contact us at:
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
