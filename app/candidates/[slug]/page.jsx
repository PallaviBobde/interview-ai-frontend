"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { supabase } from "../../../lib/supabaseClient";
import { ResumeView } from "../../components/dashboard/candidate/ResumeView";

export default function PublicCandidateProfilePage() {
  const { slug } = useParams();

  const [candidate, setCandidate] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!slug) return;

    const fetchCandidate = async () => {
      const { data, error } = await supabase
        .from("candidate_profile")
        .select("*")
        .eq("public_slug", slug)
        .eq("is_public", true)
        .maybeSingle();

      if (error || !data) {
        setError("Profile not available");
      } else {
        setCandidate(data);
      }

      setLoading(false);
    };

    fetchCandidate();
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-500">
        Loading profile...
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center text-center">
        <div>
          <h2 className="text-xl font-semibold">{error}</h2>
          <p className="text-gray-500 mt-2">
            This profile is private or does not exist.
          </p>
        </div>
      </div>
    );
  }

  /* ---------------- PROFILE VIEW ---------------- */
  return (
    <div className="min-h-screen bg-gray-50 py-10 px-4">
        <ResumeView candidateInformation={candidate} />
    </div>
  );
}
