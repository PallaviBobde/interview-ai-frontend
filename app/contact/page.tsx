"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import Button from "../components/ui/Button";
import {
  EnvelopeIcon,
  ShieldCheckIcon,
  BriefcaseIcon,
  MapPinIcon,
  UserIcon,
  AtSymbolIcon,
  ChatBubbleLeftRightIcon,
  CheckCircleIcon,
} from "@heroicons/react/24/outline";

export default function ContactPage() {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);

    const form = e.currentTarget;
    const formData = new FormData(form);

    const { error } = await supabase.from("contact_messages").insert({
      name: formData.get("name"),
      email: formData.get("email"),
      message: formData.get("message"),
    });

    setLoading(false);

    if (!error) {
      setSuccess(true);
      form.reset();
    } else {
      alert("Something went wrong. Please try again.");
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-24 px-4 text-gray-700">
      <div className="max-w-5xl mx-auto grid md:grid-cols-2 gap-12">
        {/* LEFT INFO */}
        <div className="bg-white rounded-2xl border border-gray-200 p-10">
          <h1 className="text-4xl font-bold mb-6 text-gray-900">
            Contact Us
          </h1>

          <p className="text-gray-600 mb-8">
            Have questions about pricing, interview credits, or platform
            security? We’re here to help.
          </p>

          <div className="space-y-6">
            <InfoRow
              title="General Support"
              value="support@talenhire.com"
            />
            <InfoRow
              title="Sales & Partnerships"
              value="sales@talenhire.com"
            />
            <InfoRow
              title="Security Issues"
              value="security@talenhire.com"
            />
            <InfoRow
              title="Business Location"
              value="India"
            />
          </div>
        </div>

        {/* RIGHT FORM */}
        <div className="bg-white rounded-2xl border border-gray-200 p-10">
          <h2 className="text-2xl font-bold mb-6 text-gray-900">
            Send us a message
          </h2>

          {success ? (
            <div className="flex flex-col items-center gap-3 text-green-500 font-medium bg-green-50 rounded-2xl p-10">
              <CheckCircleIcon className="w-10 h-10" />
              Message sent successfully. We’ll get back to you soon.
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <InputField
                label="Full Name"
                name="name"
                placeholder="Your name"
                icon={UserIcon}
              />

              <InputField
                label="Email Address"
                name="email"
                type="email"
                placeholder="you@example.com"
                icon={AtSymbolIcon}
              />

              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">
                  Message
                </label>
                <div className="relative">
                  <ChatBubbleLeftRightIcon className="absolute top-3 left-3 w-5 h-5 text-gray-400" />
                  <textarea
                    name="message"
                    rows={5}
                    required
                    placeholder="Your message"
                    className="w-full border border-gray-300 rounded-lg pl-10 pr-4 py-2 focus:ring-2 focus:ring-[#39b7fb]"
                  />
                </div>
              </div>

              <Button
                type="submit"
                disabled={loading}
                className="w-full bg-[#39b7fb] text-white py-3"
              >
                {loading ? "Sending..." : "Send Message"}
              </Button>

              <p className="text-xs text-gray-500 text-center">
                We usually respond within 24 hours on business days.
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------------- SMALL COMPONENTS ---------------- */

function InfoRow({
  title,
  value,
}: {
  title: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <div>
        <h3 className="text-sm font-semibold text-gray-500">{title}</h3>
        <p className="text-gray-900 font-medium">{value}</p>
      </div>
    </div>
  );
}

function InputField({
  label,
  name,
  placeholder,
  type = "text",
  icon: Icon,
}: {
  label: string;
  name: string;
  placeholder: string;
  type?: string;
  icon: any;
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-600 mb-1">
        {label}
      </label>
      <div className="relative">
        <Icon className="absolute top-3 left-3 w-5 h-5 text-gray-400" />
        <input
          name={name}
          type={type}
          required
          placeholder={placeholder}
          className="w-full border border-gray-300 rounded-lg pl-10 pr-4 py-2 focus:ring-2 focus:ring-[#39b7fb]"
        />
      </div>
    </div>
  );
}
