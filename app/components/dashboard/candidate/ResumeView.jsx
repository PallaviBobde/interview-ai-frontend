import html2pdf from "html2pdf.js";

export const ResumeView = ({ candidateInformation }) => {
  const downloadResumePDF = () => {
    const element = document.getElementById("resume-pdf");
    if (!element) return;

    const options = {
      margin: [12, 12, 12, 12],
      filename: `${candidateInformation.first_name}_${candidateInformation.last_name}_Resume.pdf`,
      image: { type: "jpeg", quality: 0.98 },

      html2canvas: {
        scale: 2,
        backgroundColor: "#ffffff",
        onclone: (doc) => {
          const root = doc.getElementById("resume-pdf");

          root.style.display = "block";
          root.style.boxSizing = "border-box";

          root.style.fontFamily = "Inter, Arial, sans-serif";
          root.style.color = "#111827";
          root.style.backgroundColor = "#ffffff";
          root.style.padding = "28px";
          root.style.lineHeight = "1.6";

          doc.querySelectorAll("*").forEach((el) => {
            const style = window.getComputedStyle(el);

            if (style.color?.includes("lab")) el.style.color = "#111827";
            if (style.backgroundColor?.includes("lab"))
              el.style.backgroundColor = "#ffffff";
            if (style.borderColor?.includes("lab"))
              el.style.borderColor = "transparent";

            el.style.boxShadow = "none";
            el.style.textShadow = "none";

            if (el.tagName === "H2") {
              el.style.color = "#2563EB";
              el.style.fontSize = "12px";
              el.style.fontWeight = "600";
              el.style.textTransform = "uppercase";
              el.style.letterSpacing = "0.06em";
              el.style.marginBottom = "10px";
            }

            if (
              el.tagName === "SPAN" &&
              el.parentElement &&
              el.parentElement.className.includes("flex")
            ) {
              el.style.display = "inline-block";
              el.style.padding = "6px 10px";
              el.style.margin = "4px 6px 4px 0";
              el.style.borderRadius = "9999px";
              el.style.color = "#374151";
              el.style.fontSize = "11px";
              el.style.fontWeight = "500";
              el.style.border = "1px solid #E5E7EB";
              el.style.background = "#F9FAFB";
              el.style.whiteSpace = "nowrap";
              el.style.lineHeight = "1.2";
            }

            if (el.tagName === "A") {
              el.style.color = "#2563EB";
              el.style.textDecoration = "underline";
              el.style.fontWeight = "500";
            }

            if (el.tagName === "P" || el.tagName === "LI") {
              el.style.fontSize = "12px";
              el.style.marginBottom = "6px";
            }
          });
        },
      },

      jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
    };

    html2pdf().set(options).from(element).save();
  };

  return (
    <div className="max-w-4xl mx-auto">
      {/* ACTION BAR */}
      <div className="flex justify-end mb-6">
        <button
          onClick={downloadResumePDF}
          className="px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition"
        >
          Download PDF
        </button>
      </div>

      {/* RESUME */}
      <div id="resume-pdf" className="bg-white p-10">
        {/* TOP RIGHT WATERMARK */}
        {/* TOP RIGHT WATERMARK */}
        <div className="relative mb-4">
          <span
            className="absolute right-0 top-0"
            style={{
              fontSize: "10px",
              fontWeight: 600,
              color: "#9CA3AF",
              letterSpacing: "0.06em",
              textTransform: "uppercase",
            }}
          >
            AIPlatform • Resume
          </span>
        </div>

        {/* HEADER */}
        <div className="mb-8">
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
    <h2 className="text-xs font-semibold text-blue-600 uppercase tracking-widest mb-3">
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
    className="text-blue-600 underline text-sm"
  >
    {label}
  </a>
);
