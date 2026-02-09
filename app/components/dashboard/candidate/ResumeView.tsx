import { ArrowDownIcon } from "@heroicons/react/24/outline";
import html2pdf from "html2pdf.js";
import Button from "../../ui/Button";
import Image from "next/image";

export const ResumeView = ({ candidateInformation }) => {
  const downloadResumePDF = () => {
    const element = document.getElementById("resume-pdf");
    if (!element) return;

    const options = {
      margin: [12, 12, 12, 12] as [number, number, number, number],
      filename: `${candidateInformation.first_name}_${candidateInformation.last_name}_Resume.pdf`,
      image: { type: "jpeg" as const, quality: 0.98 },

      html2canvas: {
        scale: 2,
        backgroundColor: "#ffffff",
        onclone: (doc) => {
          const root = doc.getElementById("resume-pdf");

          // Force safe base styles
          root.style.fontFamily = "Inter, Arial, sans-serif";
          root.style.color = "#111827";
          root.style.backgroundColor = "#ffffff";
          root.style.padding = "28px";
          root.style.lineHeight = "1.6";

          // 🔴 IMPORTANT: sanitize lab() colors
          doc.querySelectorAll("*").forEach((el) => {
            const style = window.getComputedStyle(el);

            // Fix unsupported LAB colors
            if (style.color?.includes("lab")) {
              el.style.color = "#111827";
            }

            if (style.backgroundColor?.includes("lab")) {
              el.style.backgroundColor = "#ffffff";
            }

            if (style.borderColor?.includes("lab")) {
              el.style.borderColor = "#E5E7EB";
            }

            // Remove effects html2canvas can't render
            el.style.boxShadow = "none";
            el.style.textShadow = "none";

            // Headings
            if (el.tagName === "H2") {
              el.style.color = "#39b7fb";
              el.style.fontSize = "11px";
              el.style.fontWeight = "600";
              el.style.textTransform = "uppercase";
              el.style.letterSpacing = "0.08em";
              el.style.marginBottom = "12px";
            }

            // Links
            if (el.tagName === "A") {
              el.style.color = "#39b7fb";
              el.style.textDecoration = "underline";
              el.style.fontWeight = "500";
            }

            // Text
            if (el.tagName === "P" || el.tagName === "LI") {
              el.style.fontSize = "12px";
              el.style.marginBottom = "6px";
            }

            // Images (logo fix)
            if (el.tagName === "IMG") {
              el.style.maxWidth = "120px";
              el.style.height = "auto";
            }
          });
        },
      },

      jsPDF: {
        unit: "mm",
        format: "a4",
        orientation: "portrait" as const,
      },
    };

    html2pdf().set(options).from(element).save();
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex justify-end mb-6">
        <Button
          onClick={downloadResumePDF}
          leftIcon={<ArrowDownIcon className="h-4 w-4" />}
        >
          Download PDF
        </Button>
      </div>

      {/* RESUME */}
      <div
        id="resume-pdf"
        className="bg-white p-10 rounded-xl text-gray-900"
        style={{
          color: "#111827",
          backgroundColor: "#ffffff",
        }}
      >
        {/* HEADER ROW */}
        <div className="flex justify-between items-start mb-6">
          {/* LEFT – Name */}
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-gray-900">
              {candidateInformation.first_name} {candidateInformation.last_name}
            </h1>

            <p className="text-sm text-gray-700 mt-1">
              {candidateInformation.current_role}
              {candidateInformation.current_company &&
                ` · ${candidateInformation.current_company}`}
            </p>

            <p className="text-sm text-gray-500">
              {candidateInformation.current_location}
              {candidateInformation.experience_years &&
                ` · ${candidateInformation.experience_years} years experience`}
            </p>

            <div className="flex flex-wrap gap-4 text-sm mt-3">
              {candidateInformation.linkedin_url && (
                <ResumeLink
                  label="LinkedIn"
                  url={candidateInformation.linkedin_url}
                />
              )}
              {candidateInformation.github_url && (
                <ResumeLink
                  label="GitHub"
                  url={candidateInformation.github_url}
                />
              )}
              {candidateInformation.portfolio_url && (
                <ResumeLink
                  label="Portfolio"
                  url={candidateInformation.portfolio_url}
                />
              )}
            </div>
          </div>

          {/* RIGHT – LOGO */}
          <Image
            src="/talenhirelogo.png"
            alt="Platform logo"
            width={120}
            height={20}
            className="h-5 w-auto"
            style={{ opacity: 0.85 }}
          />
        </div>

        {/* SUMMARY */}
        {candidateInformation.about && (
          <Section title="Summary">
            <p className="text-sm text-gray-700 leading-relaxed">
              {candidateInformation.about}
            </p>
          </Section>
        )}

        {/* SKILLS */}
        {Array.isArray(candidateInformation.skills) &&
          candidateInformation.skills.length > 0 && (
            <Section title="Skills">
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "6px",
                }}
              >
                {candidateInformation.skills.map((skill, i) => (
                  <div
                    key={i}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      padding: "4px 10px",
                      fontSize: "11px",
                      backgroundColor: "#F3F4F6",
                      color: "#1F2937",
                      borderRadius: "9999px",
                      lineHeight: "1.2",
                      whiteSpace: "nowrap",
                    }}
                  >
                    <span>{skill.name}</span>
                    {skill.experience_years > 0 && (
                      <span
                        style={{
                          marginLeft: "4px",
                          fontSize: "10px",
                          color: "#6B7280",
                        }}
                      >
                        ({skill.experience_years} yrs)
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </Section>
          )}

        {/* EXPERIENCE */}
        {candidateInformation.work_experience?.length > 0 && (
          <Section title="Work Experience">
            {candidateInformation.work_experience.map((exp, i) => (
              <div key={i} className="mb-6">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-semibold text-gray-900">{exp.role}</h3>
                    <p className="text-sm text-gray-700">{exp.company_name}</p>
                  </div>
                  <p className="text-xs text-gray-500 whitespace-nowrap">
                    {exp.start_date} –{" "}
                    {exp.currently_working ? "Present" : exp.end_date}
                  </p>
                </div>

                {exp.description && (
                  <p className="text-sm text-gray-700 mt-2">
                    {exp.description}
                  </p>
                )}
              </div>
            ))}
          </Section>
        )}

        {/* PROJECTS */}
        {candidateInformation.projects?.length > 0 && (
          <Section title="Projects">
            {candidateInformation.projects.map((p, i) => (
              <div key={i} className="mb-5">
                <h3 className="font-medium text-gray-900">{p.project_name}</h3>

                {p.description && (
                  <p className="text-sm text-gray-700 mt-1">{p.description}</p>
                )}

                {p.project_link && (
                  <a
                    href={p.project_link}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm text-blue-600 underline mt-1 inline-block"
                  >
                    {p.project_link}
                  </a>
                )}
              </div>
            ))}
          </Section>
        )}

        {/* EDUCATION */}
        {candidateInformation.education?.length > 0 && (
          <Section title="Education">
            {candidateInformation.education.map((edu, i) => (
              <div key={i} className="mb-4">
                <h3 className="font-medium text-gray-900">{edu.degree}</h3>
                <p className="text-sm text-gray-700">{edu.university}</p>
                <p className="text-xs text-gray-500">
                  {edu.start_year} – {edu.end_year}
                </p>
              </div>
            ))}
          </Section>
        )}
      </div>
    </div>
  );
};

/* ---------------- HELPERS ---------------- */

const Section = ({ title, children }) => (
  <section className="mb-8">
    <h2
      style={{
        color: "#39b7fb",
        fontSize: "11px",
        fontWeight: 600,
        letterSpacing: "0.08em",
        textTransform: "uppercase",
        marginBottom: "12px",
      }}
    >
      {title}
    </h2>
    {children}
  </section>
);

const ResumeLink = ({ label, url }) => (
  <a
    href={url}
    target="_blank"
    rel="noreferrer"
    style={{
      color: "#39b7fb",
      fontSize: "13px",
      fontWeight: 500,
      textDecoration: "underline",
    }}
  >
    {label}
  </a>
);
