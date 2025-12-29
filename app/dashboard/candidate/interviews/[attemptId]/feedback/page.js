"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "../../../../../../lib/supabaseClient";
import Loader from "../../../../../components/common/Loader";

export default function FeedbackPage() {
  const { attemptId } = useParams();
  const [data, setData] = useState(null);

  useEffect(() => {
    supabase
      .from("interview_evaluation")
      .select("*")
      .eq("interview_attempt_id", attemptId)
      .single()
      .then(({ data }) => setData(data));
  }, []);

  console.log(data);

  if (!data) return <Loader
          fullScreen
          role="candidate"
          text="Loading feedback..."
        />

  return (
    <div className="text-gray-700 border border-gray-200 p-6 rounded-lg bg-white shadow-md">
      <h1 className="font-bold text-2xl mb-10">Interview Feedback</h1> 
      <p><b>Strengths:</b> {data.strengths}</p>
      <p><b>Weaknesses:</b> {data.weaknesses}</p>
      <p><b>Summary:</b> {data.final_summary}</p>
    </div>
  );
}
