import { AcademicCapIcon, BoltIcon, BriefcaseIcon, CalendarIcon, ChartBarIcon, ClockIcon, CurrencyDollarIcon, DevicePhoneMobileIcon, DocumentTextIcon, EyeSlashIcon, LightBulbIcon, LockOpenIcon, PlayCircleIcon, ScaleIcon, ServerIcon, ShieldCheckIcon, TrophyIcon, UserGroupIcon } from "@heroicons/react/24/outline";

export const FeatureItems = [
  {
    recruiter: [
      {
        icon: BoltIcon,
        title: "10x Screening Speed",
        description:
          "Screen more candidates in less time with automated, on-demand interviews",
        color: "blue",
      },
      {
        icon: ChartBarIcon,
        title: "Data-Driven Insights",
        description:
          "Get AI-powered analysis and structured feedback for objective comparisons",
        color: "blue",
      },
      {
        icon: ScaleIcon,
        title: "Bias-Free Evaluation",
        description:
          "Standardized questions and scoring eliminate unconscious bias",
        color: "blue",
      },
      {
        icon: UserGroupIcon,
        title: "Team Collaboration",
        description:
          "Share candidate profiles and insights with your entire hiring team",
        color: "blue",
      },
      {
        icon: CurrencyDollarIcon,
        title: "Pay Per Interview",
        description:
          "Only pay when you actually interview a candidate. No monthly commitments.",
        color: "blue",
      },
      {
        icon: DevicePhoneMobileIcon,
        title: "Mobile-First Experience",
        description:
          "Candidates can complete interviews on any device, anywhere",
        color: "blue",
      },
    ],
    candidate: [
      {
        icon: CalendarIcon,
        title: "Interview Anytime",
        description:
          "Complete interviews at your convenience—no scheduling required",
        color: "green",
      },
      {
        icon: LightBulbIcon,
        title: "Clear Expectations",
        description:
          "Know exactly what skills will be assessed before you begin",
        color: "green",
      },
      {
        icon: ShieldCheckIcon,
        title: "Fair Evaluation",
        description:
          "Standardized questions ensure equal opportunity for all candidates",
        color: "green",
      },
      {
        icon: ClockIcon,
        title: "Take Your Time",
        description: "No rush—think through your answers without pressure",
        color: "green",
      },
      {
        icon: AcademicCapIcon,
        title: "Learn & Improve",
        description:
          "Get feedback to enhance your interview skills for next time",
        color: "green",
      },
      {
        icon: TrophyIcon,
        title: "Showcase Skills",
        description:
          "Present your true abilities in a structured, professional format",
        color: "green",
      },
    ],
  },
];

export const UseCaseItems = {
  recruiter: [
    {
      title: "Startups",
      desc: "Hire fast without a dedicated HR team",
    },
    {
      title: "Enterprises",
      desc: "Standardize interviews across departments",
    },
    {
      title: "Staffing Agencies",
      desc: "Screen thousands without burnout",
    },
    {
      title: "Remote Teams",
      desc: "Hire globally without timezone friction",
    },
  ],
  candidate: [
    {
      title: "Freshers",
      desc: "Fair evaluation without bias",
    },
    {
      title: "Professionals",
      desc: "Showcase real-world skills",
    },
    {
      title: "Career Switchers",
      desc: "Prove capability, not just resume",
    },
    {
      title: "Remote Job Seekers",
      desc: "Interview globally, stress-free",
    },
  ],
};

export const StepCardItems = {
  recruiter: [
    {
      number: "1",
      title: "Create Interview",
      description:
        "Set up structured interviews with role-specific questions in minutes",
      icon: DocumentTextIcon,
    },
    {
      number: "2",
      title: "Invite Candidates",
      description:
        "Share interview links and let candidates complete them on their schedule",
      icon: UserGroupIcon,
    },
    {
      number: "3",
      title: "Review & Hire",
      description:
        "Get AI-powered insights and make data-driven hiring decisions",
      icon: ChartBarIcon,
    },
  ],
  candidate: [
    {
      number: "1",
      title: "Apply for Roles",
      description:
        "Browse opportunities and submit your application with one click",
      icon: BriefcaseIcon,
    },
    {
      number: "2",
      title: "Complete Interview",
      description:
        "Take the AI interview at your convenience—anytime,   anywhere",
      icon: PlayCircleIcon,
    },
    {
      number: "3",
      title: "Receive Feedback",
      description: "Get fair evaluation and timely updates on your application",
      icon: AcademicCapIcon,
    },
  ],
};

export const StatCardItems = {
  recruiter: [
    {
      value: "60%",
      label: "Faster Time-to-Hire",
      description: "Companies reduce hiring timelines significantly",
      color: "blue",
    },
    {
      value: "40%",
      label: "Cost Reduction",
      description: "Lower screening costs with automated processes",
      color: "blue",
    },
    {
      value: "90%",
      label: "Candidate Satisfaction",
      description: "Higher satisfaction with transparent process",
      color: "blue",
    },
    {
      value: "10x",
      label: "More Candidates Screened",
      description: "Screen more applicants without extra hours",
      color: "blue",
    },
  ],
  candidate: [
    {
      value: "0",
      label: "Scheduling Conflicts",
      description: "Interview anytime that works for you",
      color: "green",
    },
    {
      value: "100%",
      label: "Equal Opportunity",
      description: "Structured evaluation for all candidates",
      color: "green",
    },
    {
      value: "85%",
      label: "Less Interview Stress",
      description: "Reduced pressure in structured format",
      color: "green",
    },
    {
      value: "24/7",
      label: "Availability",
      description: "Complete interviews on your schedule",
      color: "green",
    },
  ],
};

export const SecurityCardItems = [
  {
    icon: ShieldCheckIcon,
    title: "GDPR Compliant",
  },
  {
    icon: LockOpenIcon,
    title: "Encrypted Data",
  },
  {
    icon: EyeSlashIcon,
    title: "No Candidate Data Selling",
  },
  {
    icon: ServerIcon,
    title: "Secure Cloud Infrastructure",
  },
];

export const PricingCardItems = [
  {
    title: "Starter",
    price: "₹2,000",
    features: [
      "10 interview credits",
      "AI-generated questions",
      "AI evaluation & scoring",
      "Integrity tracking included",
      "Credits never expire",
    ],
  },
  {
    title: "Pro",
    price: "₹5,000",
    features: [
      "30 interview credits",
      "AI-generated questions",
      "Detailed AI evaluation",
      "Integrity & behavior analysis",
      "Priority support",
      "Credits never expire",
    ],
  },
  {
    title: "Custom",
    price: "Custom",
    features: [
      "100+ interview credits",
      "Volume-based pricing",
      "Dedicated onboarding",
      "Priority support",
    ],
  },
];

export const FaqItems = [
  {
    q: "How does pricing work?",
    a: "You pay only for completed interviews. No subscriptions or recurring charges.",
  },
  {
    q: "Do interview credits expire?",
    a: "No. Purchased interview credits never expire.",
  },
  {
    q: "Can candidates retake interviews?",
    a: "No retakes to ensure fairness and integrity.",
  },
  {
    q: "Is my interview data private?",
    a: "Yes. All data is encrypted and never shared with third parties.",
  },
];
