"use client";

import { useState } from "react";
import { ArrowUpTrayIcon, DocumentTextIcon, XMarkIcon } from "@heroicons/react/24/outline";
import Button from "../../../components/ui/Button";
import { supabase } from "../../../../lib/supabaseClient";

export default function ResumeUpload({ onParsed, onClose }) {
  const [file, setFile] = useState(null);
  const [parsing, setParsing] = useState(false);
  const [error, setError] = useState("");

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    
    if (!selectedFile) return;

    const validTypes = [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ];

    if (!validTypes.includes(selectedFile.type)) {
      setError("Please upload a PDF or Word document");
      return;
    }

    if (selectedFile.size > 5 * 1024 * 1024) {
      setError("File size should be less than 5MB");
      return;
    }

    setFile(selectedFile);
    setError("");
  };

  const parseResume = async () => {
    if (!file) return;

    setParsing(true);
    setError("");

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const token = session?.access_token;
      if (!token) {
        throw new Error("Please log in to parse resumes");
      }

      const formData = new FormData();
      formData.append("resume", file);

      const response = await fetch("/api/parse-resume", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      if (!response.ok) {
        throw new Error("Failed to parse resume");
      }

      const parsedData = await response.json();
      onParsed(parsedData);
      onClose();
    } catch (err) {
      setError(err.message || "Failed to parse resume. Please try again.");
    } finally {
      setParsing(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl max-w-md w-full p-6 space-y-6">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900">
            Upload Resume
          </h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition"
          >
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>

        <div>
          <label
            htmlFor="resume-upload"
            className={`
              block border-2 border-dashed rounded-lg p-8 text-center cursor-pointer
              transition-colors
              ${file ? "border-[#39b7fb] bg-[#39b7fb]/5" : "border-gray-300 hover:border-[#39b7fb]"}
            `}
          >
            {file ? (
              <div className="space-y-3">
                <DocumentTextIcon className="w-12 h-12 mx-auto text-[#39b7fb]" />
                <div>
                  <p className="font-medium text-gray-900">{file.name}</p>
                  <p className="text-sm text-gray-500">
                    {(file.size / 1024).toFixed(1)} KB
                  </p>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    setFile(null);
                  }}
                  className="text-sm text-gray-500 hover:text-gray-700"
                >
                  Remove
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <ArrowUpTrayIcon className="w-12 h-12 mx-auto text-gray-400" />
                <div>
                  <p className="font-medium text-gray-700">
                    Click to upload or drag and drop
                  </p>
                  <p className="text-sm text-gray-500 mt-1">
                    PDF or Word document (Max 5MB)
                  </p>
                </div>
              </div>
            )}
          </label>

          <input
            id="resume-upload"
            type="file"
            accept=".pdf,.doc,.docx"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3">
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <p className="text-sm text-blue-900">
            <strong>AI will extract:</strong> Name, contact info, work experience,
            education, skills, and projects from your resume.
          </p>
        </div>

        <div className="flex gap-3">
          <Button onClick={onClose} variant="secondary" className="flex-1">
            Cancel
          </Button>
          <Button
            onClick={parseResume}
            disabled={!file || parsing}
            className="flex-1 bg-[#39b7fb] hover:bg-[#1ea7ea]"
          >
            {parsing ? "Parsing..." : "Parse Resume"}
          </Button>
        </div>
      </div>
    </div>
  );
}
