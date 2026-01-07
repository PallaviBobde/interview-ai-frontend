'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabaseClient';
import {
  PlayIcon,
  AcademicCapIcon,
  ChartBarIcon,
  ClockIcon,
  DocumentTextIcon,
  ArrowPathIcon,
  CheckCircleIcon,
  LightBulbIcon,
  UserGroupIcon,
  TrophyIcon,
  ArrowRightIcon,
  BookOpenIcon,
  MicrophoneIcon,
  SparklesIcon,
  ChartPieIcon,
  VideoCameraIcon,
  EyeIcon,
  XMarkIcon,
  ArrowLeftIcon,
  ChevronRightIcon
} from '@heroicons/react/24/outline';

export default function MockInterviewPage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState('practice'); // 'practice' or 'study'
  const [selectedRole, setSelectedRole] = useState(null);
  const [selectedSkill, setSelectedSkill] = useState(null);
  const [selectedExperience, setSelectedExperience] = useState('mid-level');
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [activeStudyCategory, setActiveStudyCategory] = useState('all');

  // Mock data
  const roles = [
    { id: 'frontend', name: 'Frontend Developer', icon: '💻', skills: ['React', 'JavaScript', 'CSS'] },
    { id: 'backend', name: 'Backend Engineer', icon: '⚙️', skills: ['Node.js', 'Python', 'AWS'] },
    { id: 'fullstack', name: 'Full Stack Developer', icon: '🔗', skills: ['React', 'Node.js', 'PostgreSQL'] },
    { id: 'hr', name: 'HR/Recruiter', icon: '👥', skills: ['Communication', 'Hiring', 'Management'] },
    { id: 'sales', name: 'Sales Executive', icon: '💰', skills: ['Negotiation', 'CRM', 'Presentation'] },
    { id: 'marketing', name: 'Marketing Specialist', icon: '📢', skills: ['SEO', 'Content', 'Analytics'] },
    { id: 'data', name: 'Data Analyst', icon: '📊', skills: ['Python', 'SQL', 'Visualization'] },
    { id: 'product', name: 'Product Manager', icon: '🎯', skills: ['Strategy', 'Roadmapping', 'User Research'] },
  ];

  const skills = [
    { id: 'technical', name: 'Technical Skills', icon: '⚡' },
    { id: 'communication', name: 'Communication', icon: '💬' },
    { id: 'problem-solving', name: 'Problem Solving', icon: '🧩' },
    { id: 'behavioral', name: 'Behavioral', icon: '🧠' },
    { id: 'leadership', name: 'Leadership', icon: '🏆' },
    { id: 'teamwork', name: 'Teamwork', icon: '🤝' },
  ];

  const experienceLevels = [
    { id: 'entry', name: 'Entry Level', description: '0-2 years experience' },
    { id: 'mid-level', name: 'Mid Level', description: '2-5 years experience' },
    { id: 'senior', name: 'Senior Level', description: '5+ years experience' },
  ];

  const studyMaterials = [
    {
      category: 'behavioral',
      title: 'Master the STAR Method',
      description: 'Learn to structure answers using Situation, Task, Action, Result framework',
      duration: '15 min read',
      topics: ['S.T.A.R. Framework', 'Example Answers', 'Common Mistakes'],
      icon: <SparklesIcon className="w-6 h-6" />
    },
    {
      category: 'technical',
      title: 'Frontend System Design',
      description: 'How to approach frontend architecture questions',
      duration: '20 min read',
      topics: ['Component Structure', 'State Management', 'Performance Optimization'],
      icon: <LightBulbIcon className="w-6 h-6" />
    },
    {
      category: 'communication',
      title: 'Clear & Confident Communication',
      description: 'Techniques to improve clarity and confidence in interviews',
      duration: '10 min read',
      topics: ['Pacing', 'Clarity', 'Confidence Cues', 'Active Listening'],
      icon: <MicrophoneIcon className="w-6 h-6" />
    },
    {
      category: 'behavioral',
      title: 'Common Behavioral Questions',
      description: 'Prepare for questions about teamwork, challenges, and achievements',
      duration: '12 min read',
      topics: ['Team Conflict', 'Biggest Challenge', 'Failure Stories', 'Success Stories'],
      icon: <BookOpenIcon className="w-6 h-6" />
    },
    {
      category: 'technical',
      title: 'Data Structures Crash Course',
      description: 'Essential data structures for technical interviews',
      duration: '25 min read',
      topics: ['Arrays & Hashmaps', 'Trees & Graphs', 'Time Complexity'],
      icon: <ChartPieIcon className="w-6 h-6" />
    },
    {
      category: 'communication',
      title: 'Video Interview Tips',
      description: 'Best practices for video interviews and body language',
      duration: '8 min read',
      topics: ['Camera Setup', 'Body Language', 'Background & Lighting', 'Eye Contact'],
      icon: <VideoCameraIcon className="w-6 h-6" />
    },
  ];

  const studyCategories = [
    { id: 'all', name: 'All Topics' },
    { id: 'behavioral', name: 'Behavioral' },
    { id: 'technical', name: 'Technical' },
    { id: 'communication', name: 'Communication' },
  ];

  const userStats = {
    completedInterviews: 5,
    averageScore: 78,
    improvement: '+12%',
    weakAreas: ['Technical Depth', 'Answer Structure'],
    strongAreas: ['Communication', 'Confidence']
  };

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user);
    });
  }, []);

  const handleStartMockInterview = () => {
    if (!user) {
      setShowLoginModal(true);
      return;
    }

    // Generate interview session based on selections
    const interviewConfig = {
      role: selectedRole,
      skill: selectedSkill,
      experience: selectedExperience
    };
    
    localStorage.setItem('mock_interview_config', JSON.stringify(interviewConfig));
    router.push('/mock-interview/session');
  };

  const handleViewStudyMaterials = () => {
    setActiveTab('study');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStudyItemClick = (item) => {
    router.push(`/study/${item.title.toLowerCase().replace(/\s+/g, '-')}`);
  };

  return (
    <main className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-blue-600 to-blue-800 text-white py-12 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center mb-4">
            <div className="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center mr-4">
              <AcademicCapIcon className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-4xl font-bold mb-2">Practice Mock Interviews</h1>
              <p className="text-xl text-blue-100">
                Practice interviews, study key topics, and improve your confidence—before real hiring interviews.
              </p>
            </div>
          </div>
          
          {/* Value Proposition */}
          <div className="bg-white/10 backdrop-blur-sm rounded-lg p-6 max-w-3xl mt-6">
            <p className="text-lg font-semibold mb-2">Interview preparation without pressure.</p>
            <p className="text-blue-100">
              Practice as many times as you want and learn exactly how to improve. No recruiters watching. No judgment.
            </p>
          </div>
        </div>
      </section>

      {/* Tab Navigation */}
      <div className="sticky top-0 z-10 bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex">
            <button
              onClick={() => setActiveTab('practice')}
              className={`px-6 py-4 font-medium text-sm border-b-2 transition-all ${
                activeTab === 'practice'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              <PlayIcon className="w-4 h-4 inline mr-2" />
              Mock Interviews
            </button>
            <button
              onClick={() => setActiveTab('study')}
              className={`px-6 py-4 font-medium text-sm border-b-2 transition-all ${
                activeTab === 'study'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              <BookOpenIcon className="w-4 h-4 inline mr-2" />
              Study Materials
            </button>
            <button
              onClick={() => setActiveTab('progress')}
              className={`px-6 py-4 font-medium text-sm border-b-2 transition-all ${
                activeTab === 'progress'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              <ChartBarIcon className="w-4 h-4 inline mr-2" />
              Your Progress
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {activeTab === 'practice' ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left Column - Interview Configuration */}
            <div className="lg:col-span-2">
              <div className="bg-white rounded-lg border border-gray-200 p-8 mb-8">
                <h2 className="text-2xl font-bold text-gray-900 mb-2">Choose Your Practice Mode</h2>
                <p className="text-gray-600 mb-6">Customize your mock interview based on your target role and skills</p>

                {/* Role Selection */}
                <div className="mb-8">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                    <UserGroupIcon className="w-5 h-5 mr-2" />
                    Role-based Mock Interviews
                  </h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {roles.map((role) => (
                      <button
                        key={role.id}
                        onClick={() => setSelectedRole(role.id)}
                        className={`p-4 rounded-lg border text-left transition-all ${
                          selectedRole === role.id
                            ? 'border-blue-600 bg-blue-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className="text-2xl mb-2">{role.icon}</div>
                        <p className="font-medium text-gray-900">{role.name}</p>
                        <p className="text-sm text-gray-500 mt-1">Common skills: {role.skills.slice(0, 2).join(', ')}</p>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Skill Selection */}
                <div className="mb-8">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                    <TrophyIcon className="w-5 h-5 mr-2" />
                    Skill-based Interviews
                  </h3>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {skills.map((skill) => (
                      <button
                        key={skill.id}
                        onClick={() => setSelectedSkill(skill.id)}
                        className={`p-4 rounded-lg border text-center transition-all ${
                          selectedSkill === skill.id
                            ? 'border-blue-600 bg-blue-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className="text-2xl mb-2">{skill.icon}</div>
                        <p className="font-medium text-gray-900">{skill.name}</p>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Experience Level */}
                <div className="mb-8">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Experience Level</h3>
                  <div className="flex flex-wrap gap-3">
                    {experienceLevels.map((level) => (
                      <button
                        key={level.id}
                        onClick={() => setSelectedExperience(level.id)}
                        className={`px-6 py-3 rounded-lg border transition-all ${
                          selectedExperience === level.id
                            ? 'border-blue-600 bg-blue-600 text-white'
                            : 'border-gray-200 text-gray-700 hover:border-gray-300'
                        }`}
                      >
                        <p className="font-medium">{level.name}</p>
                        <p className="text-sm opacity-80">{level.description}</p>
                      </button>
                    ))}
                  </div>
                </div>

                {/* CTA Buttons */}
                <div className="flex flex-col sm:flex-row gap-4 pt-6 border-t border-gray-200">
                  <button
                    onClick={handleStartMockInterview}
                    disabled={!selectedRole}
                    className={`flex-1 py-4 rounded-lg font-bold transition flex items-center justify-center ${
                      selectedRole
                        ? 'bg-blue-600 hover:bg-blue-700 text-white'
                        : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                    }`}
                  >
                    <PlayIcon className="w-5 h-5 mr-2" />
                    Start Mock Interview
                  </button>
                  <button
                    onClick={handleViewStudyMaterials}
                    className="flex-1 py-4 rounded-lg font-bold border-2 border-blue-600 text-blue-600 hover:bg-blue-50 transition flex items-center justify-center"
                  >
                    <BookOpenIcon className="w-5 h-5 mr-2" />
                    View Study Materials
                  </button>
                </div>
              </div>

              {/* What You Get Section */}
              <div className="bg-white rounded-lg border border-gray-200 p-8">
                <h2 className="text-2xl font-bold text-gray-900 mb-6">What You Get From Mock Interviews</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <BenefitCard
                    icon={<LightBulbIcon className="w-6 h-6" />}
                    title="Realistic Interview Questions"
                    description="Questions based on real interviews for your selected role and experience level"
                  />
                  <BenefitCard
                    icon={<ClockIcon className="w-6 h-6" />}
                    title="AI-Led Question Flow"
                    description="Smart question progression based on your answers"
                  />
                  <BenefitCard
                    icon={<ChartBarIcon className="w-6 h-6" />}
                    title="Instant AI Feedback"
                    description="Detailed feedback on answers, clarity, confidence, and structure"
                  />
                  <BenefitCard
                    icon={<DocumentTextIcon className="w-6 h-6" />}
                    title="Recording & Transcript"
                    description="Review your interview recording and get a full transcript"
                  />
                </div>
              </div>
            </div>

            {/* Right Column - Learning Flow & Stats */}
            <div className="space-y-8">
              {/* Suggested Learning Flow */}
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <h3 className="font-bold text-gray-900 mb-4 flex items-center">
                  <SparklesIcon className="w-5 h-5 mr-2" />
                  Recommended Learning Flow
                </h3>
                <div className="space-y-4">
                  <Step number="1" title="Review study materials" description="Prepare with role-specific guides" />
                  <Step number="2" title="Take a mock interview" description="Practice with realistic questions" />
                  <Step number="3" title="Review AI feedback" description="Understand your strengths & areas to improve" />
                  <Step number="4" title="Reattempt interview" description="Apply learnings and improve scores" />
                  <Step number="5" title="Apply for real jobs" description="Interview with confidence" />
                </div>
              </div>

              {/* Performance Tracking */}
              {user && (
                <div className="bg-white rounded-lg border border-gray-200 p-6">
                  <h3 className="font-bold text-gray-900 mb-4 flex items-center">
                    <ChartBarIcon className="w-5 h-5 mr-2" />
                    Your Progress
                  </h3>
                  <div className="space-y-4">
                    <StatItem label="Mock interviews completed" value={userStats.completedInterviews} />
                    <StatItem label="Average score" value={`${userStats.averageScore}%`} />
                    <StatItem label="Improvement" value={userStats.improvement} positive />
                    
                    <div className="pt-4 border-t border-gray-200">
                      <p className="text-sm font-medium text-gray-900 mb-2">Strong Areas:</p>
                      <div className="flex flex-wrap gap-2">
                        {userStats.strongAreas.map((area, idx) => (
                          <span key={idx} className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm">
                            {area}
                          </span>
                        ))}
                      </div>
                    </div>
                    
                    <div className="pt-4 border-t border-gray-200">
                      <p className="text-sm font-medium text-gray-900 mb-2">Areas to Improve:</p>
                      <div className="flex flex-wrap gap-2">
                        {userStats.weakAreas.map((area, idx) => (
                          <span key={idx} className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
                            {area}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Quick Tip */}
              <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-lg p-6">
                <div className="flex items-start">
                  <LightBulbIcon className="w-6 h-6 text-green-600 mr-3 flex-shrink-0" />
                  <div>
                    <p className="font-medium text-green-900 mb-2">Pro Tip</p>
                    <p className="text-green-800 text-sm">
                      Retake mock interviews to improve scores before real applications. Each attempt builds confidence.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : activeTab === 'study' ? (
          <div>
            <div className="bg-white rounded-lg border border-gray-200 p-8 mb-8">
              <div className="flex flex-col md:flex-row md:items-center justify-between mb-8">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">Prepare Before You Practice</h2>
                  <p className="text-gray-600">
                    Use curated study materials designed to help you answer better—not just memorize.
                  </p>
                </div>
                <div className="mt-4 md:mt-0">
                  <p className="text-sm text-gray-500 mb-2">Free for all candidates</p>
                  <div className="flex items-center text-green-600">
                    <CheckCircleIcon className="w-5 h-5 mr-2" />
                    <span className="font-medium">No subscription required</span>
                  </div>
                </div>
              </div>

              {/* Study Categories */}
              <div className="flex flex-wrap gap-2 mb-8">
                {studyCategories.map((category) => (
                  <button
                    key={category.id}
                    onClick={() => setActiveStudyCategory(category.id)}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                      activeStudyCategory === category.id
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {category.name}
                  </button>
                ))}
              </div>

              {/* Study Materials Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {studyMaterials
                  .filter(item => activeStudyCategory === 'all' || item.category === activeStudyCategory)
                  .map((item, index) => (
                    <StudyCard
                      key={index}
                      item={item}
                      onClick={() => handleStudyItemClick(item)}
                    />
                  ))}
              </div>
            </div>

            {/* Study Resources List */}
            <div className="bg-white rounded-lg border border-gray-200 p-8">
              <h3 className="text-xl font-semibold text-gray-900 mb-6">Study Resources Include:</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <ResourceItem
                  title="Common interview questions & ideal answer structures"
                  examples={["Tell me about yourself", "Why do you want to work here?", "Describe a challenge you faced"]}
                />
                <ResourceItem
                  title="Role-specific topics and explanations"
                  examples={["System design principles", "Technical architecture", "Project methodologies"]}
                />
                <ResourceItem
                  title="Behavioral interview frameworks (STAR method)"
                  examples={["Situation setup", "Task description", "Action steps", "Results achieved"]}
                />
                <ResourceItem
                  title="Communication & confidence tips"
                  examples={["Body language", "Voice modulation", "Active listening", "Clear articulation"]}
                />
                <ResourceItem
                  title="Sample answers and dos & don'ts"
                  examples={["Strong vs weak answers", "Common mistakes", "Best practices"]}
                />
                <ResourceItem
                  title="Technical concepts (where applicable)"
                  examples={["Data structures", "Algorithms", "System design", "Debugging techniques"]}
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-lg border border-gray-200 p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Your Progress & Improvement</h2>
            
            {/* Stats Overview */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-8">
              <div className="bg-blue-50 rounded-lg p-6">
                <p className="text-sm text-blue-600 font-medium mb-2">Interviews Completed</p>
                <p className="text-3xl font-bold text-gray-900">{userStats.completedInterviews}</p>
              </div>
              <div className="bg-green-50 rounded-lg p-6">
                <p className="text-sm text-green-600 font-medium mb-2">Average Score</p>
                <p className="text-3xl font-bold text-gray-900">{userStats.averageScore}%</p>
              </div>
              <div className="bg-purple-50 rounded-lg p-6">
                <p className="text-sm text-purple-600 font-medium mb-2">Improvement</p>
                <p className="text-3xl font-bold text-gray-900">{userStats.improvement}</p>
              </div>
              <div className="bg-orange-50 rounded-lg p-6">
                <p className="text-sm text-orange-600 font-medium mb-2">Hours Practiced</p>
                <p className="text-3xl font-bold text-gray-900">8.5</p>
              </div>
            </div>

            {/* Improvement Timeline */}
            <div className="mb-8">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Improvement Over Time</h3>
              <div className="bg-gray-50 rounded-lg p-6">
                <div className="flex items-center justify-center h-64">
                  <div className="text-center">
                    <ChartBarIcon className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-600">Your progress chart will appear here after more practice sessions</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Recommendation */}
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg p-6">
              <div className="flex items-center">
                <ArrowPathIcon className="w-6 h-6 text-blue-600 mr-3 flex-shrink-0" />
                <div>
                  <p className="font-medium text-blue-900 mb-2">Keep Practicing!</p>
                  <p className="text-blue-800">
                    Candidates who complete 3+ mock interviews show 40% higher confidence in real interviews.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* FAQ Section */}
        <div className="mt-12 bg-white rounded-lg border border-gray-200 p-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Frequently Asked Questions</h2>
          <div className="space-y-6">
            <FAQ
              question="Can I use mock interviews without applying for jobs?"
              answer="Yes. Mock interviews are independent and pressure-free. You can practice as much as you want without any job applications."
            />
            <FAQ
              question="Do recruiters see my mock interviews?"
              answer="No. Practice interviews and study activity are completely private to you. Only you can see your practice sessions."
            />
            <FAQ
              question="Are study materials included for free?"
              answer="Yes. Core study materials are available to all candidates at no cost. We believe in making interview preparation accessible."
            />
            <FAQ
              question="Can I repeat mock interviews?"
              answer="Yes. You can retake mock interviews unlimited times. Each attempt helps you improve and build confidence."
            />
          </div>
        </div>
      </div>

      {/* Login Modal */}
      {showLoginModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-8 max-w-md w-full">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-gray-900">Sign in to practice</h3>
              <button
                onClick={() => setShowLoginModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <XMarkIcon className="w-6 h-6" />
              </button>
            </div>
            <p className="text-gray-600 mb-6">
              Create a free account to start practicing mock interviews with AI feedback.
            </p>
            <div className="space-y-3">
              <button
                onClick={() => router.push('/auth/signup?role=candidate&redirect=/practice')}
                className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition"
              >
                Create Free Account
              </button>
              <button
                onClick={() => router.push('/auth/login?role=candidate&redirect=/practice')}
                className="w-full border border-gray-300 text-gray-700 py-3 rounded-lg hover:bg-gray-50 transition"
              >
                Sign in to Existing Account
              </button>
            </div>
            <p className="text-sm text-gray-500 mt-6 text-center">
              No credit card required. Start practicing immediately.
            </p>
          </div>
        </div>
      )}
    </main>
  );
}

// Sub-components
function BenefitCard({ icon, title, description }) {
  return (
    <div className="flex items-start p-4 bg-gray-50 rounded-lg">
      <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center mr-4 flex-shrink-0">
        <div className="text-blue-600">
          {icon}
        </div>
      </div>
      <div>
        <h4 className="font-semibold text-gray-900 mb-1">{title}</h4>
        <p className="text-sm text-gray-600">{description}</p>
      </div>
    </div>
  );
}

function Step({ number, title, description }) {
  return (
    <div className="flex items-start">
      <div className="w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold mr-4 flex-shrink-0">
        {number}
      </div>
      <div>
        <p className="font-medium text-gray-900">{title}</p>
        <p className="text-sm text-gray-600">{description}</p>
      </div>
    </div>
  );
}

function StatItem({ label, value, positive }) {
  return (
    <div className="flex justify-between items-center">
      <span className="text-gray-600">{label}</span>
      <span className={`font-bold ${positive ? 'text-green-600' : 'text-gray-900'}`}>
        {value}
      </span>
    </div>
  );
}

function StudyCard({ item, onClick }) {
  return (
    <button
      onClick={onClick}
      className="bg-white border border-gray-200 rounded-lg p-6 text-left hover:border-blue-300 hover:shadow-md transition-all group"
    >
      <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-4 text-blue-600">
        {item.icon}
      </div>
      <h4 className="font-bold text-gray-900 mb-2 group-hover:text-blue-600 transition">{item.title}</h4>
      <p className="text-sm text-gray-600 mb-4">{item.description}</p>
      <div className="flex items-center justify-between">
        <div className="flex items-center text-gray-500 text-sm">
          <ClockIcon className="w-3 h-3 mr-1" />
          {item.duration}
        </div>
        <div className="flex items-center text-blue-600 text-sm">
          <span>Start studying</span>
          <ArrowRightIcon className="w-3 h-3 ml-1 group-hover:translate-x-1 transition-transform" />
        </div>
      </div>
      <div className="flex flex-wrap gap-2 mt-4">
        {item.topics.slice(0, 2).map((topic, idx) => (
          <span key={idx} className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded">
            {topic}
          </span>
        ))}
        {item.topics.length > 2 && (
          <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded">
            +{item.topics.length - 2} more
          </span>
        )}
      </div>
    </button>
  );
}

function ResourceItem({ title, examples }) {
  return (
    <div className="bg-gray-50 rounded-lg p-5">
      <h4 className="font-medium text-gray-900 mb-3">{title}</h4>
      <ul className="space-y-2">
        {examples.map((example, idx) => (
          <li key={idx} className="flex items-center text-sm text-gray-600">
            <div className="w-1.5 h-1.5 bg-blue-500 rounded-full mr-2"></div>
            {example}
          </li>
        ))}
      </ul>
    </div>
  );
}

function FAQ({ question, answer }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="border border-gray-200 rounded-lg">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-6 py-4 text-left flex justify-between items-center hover:bg-gray-50 transition"
      >
        <span className="font-medium text-gray-900">{question}</span>
        <ChevronRightIcon className={`w-5 h-5 text-gray-400 transition-transform ${isOpen ? 'rotate-90' : ''}`} />
      </button>
      {isOpen && (
        <div className="px-6 pb-4">
          <p className="text-gray-600">{answer}</p>
        </div>
      )}
    </div>
  );
}