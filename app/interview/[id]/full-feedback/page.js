// for interviewer

// components/RecruiterFeedbackDashboard.js
'use client';

import { useState } from 'react';
import {
  ArrowLeftIcon,
  UserCircleIcon,
  BuildingOfficeIcon,
  CalendarDaysIcon,
  ClockIcon,
  StarIcon,
  CheckCircleIcon,
  XCircleIcon,
  PauseCircleIcon,
  ChatBubbleLeftRightIcon,
  CodeBracketIcon,
  ChartBarIcon,
  DocumentTextIcon,
  EyeIcon,
//   DownloadIcon,
  ShareIcon,
  FlagIcon,
  ExclamationCircleIcon,
  LightBulbIcon,
  UsersIcon,
  ArrowTrendingUpIcon,
  AcademicCapIcon,
  MicrophoneIcon,
  VideoCameraIcon,
  ArrowDownIcon,
} from '@heroicons/react/24/outline';
import { StarIcon as StarIconSolid } from '@heroicons/react/24/solid';

const RecruiterFeedbackDashboard = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [decision, setDecision] = useState('');
  const [notes, setNotes] = useState('');

  // Mock data for recruiter view
  const candidateData = {
    candidate: {
      id: 'CAN-2024-001-5678',
      name: 'John Smith',
      email: 'john.smith@email.com',
      phone: '+1 (555) 123-4567',
      location: 'San Francisco, CA',
      linkedin: 'linkedin.com/in/johnsmith',
      portfolio: 'johnsmith.dev',
      yearsExperience: 3,
      currentRole: 'Frontend Developer',
      noticePeriod: '2 weeks',
      expectedSalary: '$120,000 - $140,000',
    },
    
    position: {
      title: 'Senior Frontend Developer',
      department: 'Engineering',
      team: 'Platform UI',
      location: 'Remote (US)',
      level: 'Mid-Senior',
      hiringManager: 'Sarah Johnson',
      recruiter: 'Michael Chen',
      status: 'Interview Completed',
    },
    
    interview: {
      id: 'INT-2024-001-5678',
      date: 'January 15, 2024',
      time: '10:30 AM - 11:15 AM EST',
      duration: '45 minutes',
      interviewer: 'AI Interview System (Alex)',
      type: 'Technical Screening',
      stage: 'First Round',
      nextStage: 'Technical Deep Dive',
      recordingId: 'REC-5678-ABCD',
      transcriptAvailable: true,
    },
    
    performance: {
      overallScore: 82,
      recommendation: 'Proceed to Next Round',
      confidence: 94,
      percentile: 76,
      comparedToAverage: '+6 points',
      timeToDecision: '24 hours',
      
      categoryScores: [
        { name: 'Technical Skills', score: 88, weight: 40, trend: 'up' },
        { name: 'Problem Solving', score: 85, weight: 30, trend: 'up' },
        { name: 'Communication', score: 78, weight: 20, trend: 'stable' },
        { name: 'Cultural Fit', score: 75, weight: 10, trend: 'stable' },
      ],
      
      comparison: {
        averageScore: 76,
        top10Percentile: 89,
        minimumRequirement: 70,
        position: 'Top 30%',
      },
    },
    
    aiAnalysis: {
      strengths: [
        "Exceptional React knowledge - scored in top 15%",
        "Clear and structured communication style",
        "Strong problem-solving methodology",
        "Shows enthusiasm for technical challenges",
        "Good time management in responses",
      ],
      
      concerns: [
        "Limited experience with TypeScript advanced features",
        "Could provide more detailed project examples",
        "Needs improvement in discussing trade-offs",
      ],
      
      redFlags: [
        "None identified",
      ],
      
      greenFlags: [
        "Asks insightful questions about team and projects",
        "Maintained eye contact throughout (video analysis)",
        "Clear and audible speech (audio quality: 92%)",
        "Professional demeanor and attire",
      ],
      
      technicalAssessment: {
        react: { score: 92, level: 'Advanced', notes: 'Strong grasp of hooks, context, performance optimization' },
        javascript: { score: 88, level: 'Advanced', notes: 'ES6+, async/await, modern patterns' },
        typescript: { score: 75, level: 'Intermediate', notes: 'Basic types, needs advanced generics practice' },
        testing: { score: 70, level: 'Intermediate', notes: 'Jest & React Testing Library experience' },
        systemDesign: { score: 65, level: 'Developing', notes: 'Needs more architecture discussion practice' },
      },
      
      behavioralInsights: {
        confidence: 85,
        clarity: 78,
        engagement: 90,
        professionalism: 88,
        teamwork: 82,
        leadership: 75,
      },
    },
    
    transcriptHighlights: [
      {
        id: 1,
        time: '05:30',
        speaker: 'Candidate',
        text: "The Virtual DOM is a lightweight representation that React uses to minimize expensive DOM operations through diffing algorithms...",
        analysis: "Excellent technical explanation - shows deep understanding",
        category: 'Technical',
      },
      {
        id: 2,
        time: '13:30',
        speaker: 'Candidate',
        text: "In my last project, I improved dashboard performance by 70% using virtualization and memoization techniques...",
        analysis: "Strong quantifiable example with technical specifics",
        category: 'Behavioral',
      },
      {
        id: 3,
        time: '17:20',
        speaker: 'Candidate',
        text: "I'd like to know about the team structure and what success looks like in the first 90 days...",
        analysis: "Insightful questions showing genuine interest",
        category: 'Engagement',
      },
    ],
    
    previousRounds: [
      {
        stage: 'Resume Screening',
        date: 'Jan 10, 2024',
        status: 'Passed',
        reviewer: 'Michael Chen',
        notes: 'Strong React experience, good portfolio projects',
      },
    ],
    
    nextSteps: [
      {
        action: 'Technical Interview',
        assignee: 'Lead Engineer',
        timeline: 'Within 7 days',
        duration: '60 minutes',
        focus: 'System design & architecture',
      },
      {
        action: 'Take-home Assessment',
        assignee: 'Hiring Manager',
        timeline: '2-3 days completion',
        duration: '4-6 hours',
        focus: 'Real-world coding challenge',
      },
      {
        action: 'Team Fit Interview',
        assignee: 'Team Members',
        timeline: 'After technical round',
        duration: '45 minutes',
        focus: 'Collaboration & culture',
      },
    ],
    
    similarCandidates: [
      {
        id: 'CAN-002',
        name: 'Alex Johnson',
        score: 85,
        status: 'In Progress',
        stage: 'Technical Round',
        note: 'Strong backend focus',
      },
      {
        id: 'CAN-003',
        name: 'Maria Garcia',
        score: 79,
        status: 'On Hold',
        stage: 'Team Interview',
        note: 'Excellent communication',
      },
      {
        id: 'CAN-004',
        name: 'David Chen',
        score: 91,
        status: 'Offer Extended',
        stage: 'Offer Stage',
        note: 'Accepted position',
      },
    ],
  };

  const getScoreColor = (score) => {
    if (score >= 85) return 'text-green-600';
    if (score >= 75) return 'text-blue-600';
    if (score >= 65) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getScoreBgColor = (score) => {
    if (score >= 85) return 'bg-green-100';
    if (score >= 75) return 'bg-blue-100';
    if (score >= 65) return 'bg-yellow-100';
    return 'bg-red-100';
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Passed': return 'text-green-600 bg-green-100';
      case 'Failed': return 'text-red-600 bg-red-100';
      case 'In Progress': return 'text-blue-600 bg-blue-100';
      case 'On Hold': return 'text-yellow-600 bg-yellow-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const handleDecision = (decisionType) => {
    setDecision(decisionType);
    // In real app, this would save to backend
  };

  const handleSaveNotes = () => {
    // In real app, this would save to backend
    alert('Notes saved successfully!');
  };

  const tabs = [
    { id: 'overview', name: 'Overview', icon: ChartBarIcon },
    { id: 'analysis', name: 'AI Analysis', icon: EyeIcon },
    { id: 'technical', name: 'Technical', icon: CodeBracketIcon },
    { id: 'behavioral', name: 'Behavioral', icon: UsersIcon },
    { id: 'transcript', name: 'Transcript', icon: DocumentTextIcon },
    { id: 'decision', name: 'Decision', icon: FlagIcon },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button
                onClick={() => window.history.back()}
                className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg"
              >
                <ArrowLeftIcon className="h-5 w-5" />
              </button>
              <div>
                <h1 className="text-sm font-semibold text-gray-900">Candidate Feedback Dashboard</h1>
                <p className="text-xs text-gray-500">Interview Analysis & Decision Tool</p>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <button className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg">
                <ShareIcon className="h-5 w-5" />
              </button>
              <button className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg">
                <ArrowDownIcon className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Candidate Info Bar */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center">
                  <UserCircleIcon className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h2 className="font-semibold text-gray-900">{candidateData.candidate.name}</h2>
                  <p className="text-sm text-gray-600">{candidateData.candidate.email}</p>
                </div>
              </div>
              
              <div className="h-8 w-px bg-gray-300"></div>
              
              <div>
                <p className="text-sm text-gray-600">Position</p>
                <p className="font-medium text-gray-900">{candidateData.position.title}</p>
              </div>
              
              <div>
                <p className="text-sm text-gray-600">Experience</p>
                <p className="font-medium text-gray-900">{candidateData.candidate.yearsExperience} years</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <div className={`px-3 py-1 rounded-full ${getScoreBgColor(candidateData.performance.overallScore)}`}>
                <span className={`font-bold ${getScoreColor(candidateData.performance.overallScore)}`}>
                  {candidateData.performance.overallScore}/100
                </span>
              </div>
              <span className="text-sm text-gray-600">Overall Score</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto p-4">
        {/* Tabs */}
        <div className="mb-6">
          <div className="border-b border-gray-200">
            <nav className="-mb-px flex space-x-8 overflow-x-auto">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`
                      whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2
                      ${activeTab === tab.id
                        ? 'border-blue-500 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                      }
                    `}
                  >
                    <Icon className="h-4 w-4" />
                    {tab.name}
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        {/* Tab Content */}
        <div className="space-y-6">
          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Performance Metrics */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Score Card */}
                <div className="bg-white rounded-xl border border-gray-200 p-6">
                  <h3 className="font-semibold text-gray-900 mb-4">Performance Score</h3>
                  <div className="text-center mb-6">
                    <div className="text-5xl font-bold text-gray-900 mb-2">
                      {candidateData.performance.overallScore}
                    </div>
                    <div className="text-sm text-gray-600">out of 100</div>
                    <div className="mt-2">
                      <span className={`px-3 py-1 rounded-full ${getScoreBgColor(candidateData.performance.overallScore)}`}>
                        <span className={`font-bold ${getScoreColor(candidateData.performance.overallScore)}`}>
                          {candidateData.performance.recommendation}
                        </span>
                      </span>
                    </div>
                  </div>
                  
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Confidence Score</span>
                      <span className="font-medium text-gray-900">{candidateData.performance.confidence}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Compared to Average</span>
                      <span className="font-medium text-green-600">{candidateData.performance.comparedToAverage}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Position</span>
                      <span className="font-medium text-gray-900">{candidateData.performance.position}</span>
                    </div>
                  </div>
                </div>

                {/* Category Scores */}
                <div className="bg-white rounded-xl border border-gray-200 p-6 lg:col-span-2">
                  <h3 className="font-semibold text-gray-900 mb-4">Category Scores</h3>
                  <div className="space-y-4">
                    {candidateData.performance.categoryScores.map((category) => (
                      <div key={category.name} className="space-y-2">
                        <div className="flex justify-between">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-gray-700">{category.name}</span>
                            <span className="text-xs text-gray-500">Weight: {category.weight}%</span>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className={`font-bold ${getScoreColor(category.score)}`}>
                              {category.score}/100
                            </span>
                            <span className={`text-xs ${category.trend === 'up' ? 'text-green-600' : 'text-gray-600'}`}>
                              {category.trend === 'up' ? '↑' : '→'}
                            </span>
                          </div>
                        </div>
                        <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${getScoreColor(category.score).replace('text-', 'bg-')}`}
                            style={{ width: `${category.score}%` }}
                          ></div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Comparison & Timeline */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Comparison */}
                <div className="bg-white rounded-xl border border-gray-200 p-6">
                  <h3 className="font-semibold text-gray-900 mb-4">Comparison Metrics</h3>
                  <div className="space-y-4">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Average Score</span>
                      <span className="font-medium text-gray-900">{candidateData.performance.comparison.averageScore}/100</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Top 10% Score</span>
                      <span className="font-medium text-purple-600">{candidateData.performance.comparison.top10Percentile}/100</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Minimum Requirement</span>
                      <span className="font-medium text-gray-900">{candidateData.performance.comparison.minimumRequirement}/100</span>
                    </div>
                    <div className="pt-4 border-t border-gray-200">
                      <div className="text-center">
                        <p className="text-sm text-gray-600">Candidate meets</p>
                        <p className="text-lg font-semibold text-green-600">All Minimum Requirements</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Interview Details */}
                <div className="bg-white rounded-xl border border-gray-200 p-6">
                  <h3 className="font-semibold text-gray-900 mb-4">Interview Details</h3>
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <CalendarDaysIcon className="h-5 w-5 text-gray-400" />
                      <div>
                        <p className="text-sm text-gray-600">Date & Time</p>
                        <p className="font-medium text-gray-900">{candidateData.interview.date} • {candidateData.interview.time}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <ClockIcon className="h-5 w-5 text-gray-400" />
                      <div>
                        <p className="text-sm text-gray-600">Duration</p>
                        <p className="font-medium text-gray-900">{candidateData.interview.duration}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <UserCircleIcon className="h-5 w-5 text-gray-400" />
                      <div>
                        <p className="text-sm text-gray-600">Interviewer</p>
                        <p className="font-medium text-gray-900">{candidateData.interview.interviewer}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <BuildingOfficeIcon className="h-5 w-5 text-gray-400" />
                      <div>
                        <p className="text-sm text-gray-600">Stage</p>
                        <p className="font-medium text-gray-900">{candidateData.interview.stage}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Quick Actions */}
                <div className="bg-gradient-to-br from-blue-50 to-purple-50 rounded-xl border border-blue-200 p-6">
                  <h3 className="font-semibold text-gray-900 mb-4">Quick Actions</h3>
                  <div className="space-y-3">
                    <button className="w-full py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium">
                      View Full Transcript
                    </button>
                    <button className="w-full py-2.5 border border-blue-300 text-blue-600 rounded-lg hover:bg-blue-50 text-sm font-medium">
                      Watch Recording
                    </button>
                    <button className="w-full py-2.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 text-sm font-medium">
                      Download Report
                    </button>
                    <button className="w-full py-2.5 bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-lg hover:opacity-90 text-sm font-medium">
                      Schedule Next Round
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* AI Analysis Tab */}
          {activeTab === 'analysis' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Strengths */}
                <div className="bg-white rounded-xl border border-gray-200 p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <CheckCircleIcon className="h-5 w-5 text-green-600" />
                    <h3 className="font-semibold text-gray-900">AI-Identified Strengths</h3>
                  </div>
                  <ul className="space-y-3">
                    {candidateData.aiAnalysis.strengths.map((strength, index) => (
                      <li key={index} className="flex items-start gap-2">
                        <div className="w-2 h-2 bg-green-500 rounded-full mt-2 flex-shrink-0"></div>
                        <span className="text-gray-700">{strength}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Concerns */}
                <div className="bg-white rounded-xl border border-gray-200 p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <ExclamationCircleIcon className="h-5 w-5 text-yellow-600" />
                    <h3 className="font-semibold text-gray-900">Areas for Development</h3>
                  </div>
                  <ul className="space-y-3">
                    {candidateData.aiAnalysis.concerns.map((concern, index) => (
                      <li key={index} className="flex items-start gap-2">
                        <div className="w-2 h-2 bg-yellow-500 rounded-full mt-2 flex-shrink-0"></div>
                        <span className="text-gray-700">{concern}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Flags */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Green Flags */}
                <div className="bg-green-50 border border-green-200 rounded-xl p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <FlagIcon className="h-5 w-5 text-green-600" />
                    <h3 className="font-semibold text-green-900">Positive Indicators</h3>
                  </div>
                  <ul className="space-y-2">
                    {candidateData.aiAnalysis.greenFlags.map((flag, index) => (
                      <li key={index} className="flex items-start gap-2">
                        <CheckCircleIcon className="h-4 w-4 text-green-600 mt-0.5" />
                        <span className="text-green-800">{flag}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Red Flags */}
                <div className="bg-red-50 border border-red-200 rounded-xl p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <FlagIcon className="h-5 w-5 text-red-600" />
                    <h3 className="font-semibold text-red-900">Potential Concerns</h3>
                  </div>
                  <ul className="space-y-2">
                    {candidateData.aiAnalysis.redFlags.map((flag, index) => (
                      <li key={index} className="flex items-start gap-2">
                        <XCircleIcon className="h-4 w-4 text-red-600 mt-0.5" />
                        <span className="text-red-800">{flag}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Behavioral Insights */}
              <div className="bg-white rounded-xl border border-gray-200 p-6">
                <h3 className="font-semibold text-gray-900 mb-6">Behavioral Insights</h3>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                  {Object.entries(candidateData.aiAnalysis.behavioralInsights).map(([metric, score]) => (
                    <div key={metric} className="bg-gray-50 rounded-lg p-4 text-center">
                      <div className="text-2xl font-bold text-gray-900 mb-1">{score}%</div>
                      <div className="text-sm text-gray-600 capitalize">
                        {metric.replace(/([A-Z])/g, ' $1').trim()}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Technical Tab */}
          {activeTab === 'technical' && (
            <div className="space-y-6">
              {/* Technical Skills Assessment */}
              <div className="bg-white rounded-xl border border-gray-200 p-6">
                <h3 className="font-semibold text-gray-900 mb-6">Technical Skills Assessment</h3>
                <div className="space-y-4">
                  {Object.entries(candidateData.aiAnalysis.technicalAssessment).map(([skill, data]) => (
                    <div key={skill} className="space-y-2">
                      <div className="flex justify-between items-center">
                        <div className="flex items-center gap-3">
                          <span className="font-medium text-gray-900 capitalize">{skill}</span>
                          <span className="text-sm px-2 py-1 bg-gray-100 text-gray-700 rounded">
                            {data.level}
                          </span>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className={`px-3 py-1 rounded-full ${getScoreBgColor(data.score)}`}>
                            <span className={`font-bold ${getScoreColor(data.score)}`}>
                              {data.score}/100
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${getScoreColor(data.score).replace('text-', 'bg-')}`}
                          style={{ width: `${data.score}%` }}
                        ></div>
                      </div>
                      <p className="text-sm text-gray-600">{data.notes}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Technical Highlights */}
              <div className="bg-white rounded-xl border border-gray-200 p-6">
                <h3 className="font-semibold text-gray-900 mb-4">Technical Response Highlights</h3>
                <div className="space-y-4">
                  {candidateData.transcriptHighlights
                    .filter(h => h.category === 'Technical')
                    .map((highlight) => (
                      <div key={highlight.id} className="border border-gray-200 rounded-lg p-4">
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium text-gray-900">{highlight.speaker}</span>
                            <span className="text-sm text-gray-500">• {highlight.time}</span>
                          </div>
                          <span className="text-xs px-2 py-1 bg-blue-100 text-blue-800 rounded">
                            {highlight.category}
                          </span>
                        </div>
                        <p className="text-gray-700 mb-3">{highlight.text}</p>
                        <div className="flex items-start gap-2">
                          <LightBulbIcon className="h-4 w-4 text-blue-600 mt-0.5" />
                          <span className="text-sm text-gray-600">{highlight.analysis}</span>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          )}

          {/* Behavioral Tab */}
          {activeTab === 'behavioral' && (
            <div className="space-y-6">
              {/* Behavioral Assessment */}
              <div className="bg-white rounded-xl border border-gray-200 p-6">
                <h3 className="font-semibold text-gray-900 mb-6">Behavioral Assessment</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h4 className="font-medium text-gray-900 mb-3">Response Quality</h4>
                    <div className="space-y-4">
                      <div>
                        <div className="flex justify-between mb-1">
                          <span className="text-sm text-gray-600">Example Specificity</span>
                          <span className="text-sm font-medium text-gray-900">8/10</span>
                        </div>
                        <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                          <div className="h-full bg-green-500 rounded-full" style={{ width: '80%' }}></div>
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between mb-1">
                          <span className="text-sm text-gray-600">Impact Quantification</span>
                          <span className="text-sm font-medium text-gray-900">7/10</span>
                        </div>
                        <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                          <div className="h-full bg-blue-500 rounded-full" style={{ width: '70%' }}></div>
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between mb-1">
                          <span className="text-sm text-gray-600">Structure & Clarity</span>
                          <span className="text-sm font-medium text-gray-900">9/10</span>
                        </div>
                        <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                          <div className="h-full bg-green-500 rounded-full" style={{ width: '90%' }}></div>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div>
                    <h4 className="font-medium text-gray-900 mb-3">Cultural Indicators</h4>
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <CheckCircleIcon className="h-5 w-5 text-green-500" />
                        <span className="text-gray-700">Shows growth mindset</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircleIcon className="h-5 w-5 text-green-500" />
                        <span className="text-gray-700">Team collaboration oriented</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircleIcon className="h-5 w-5 text-green-500" />
                        <span className="text-gray-700">Adaptable to change</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <LightBulbIcon className="h-5 w-5 text-blue-500" />
                        <span className="text-gray-700">Could improve leadership examples</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Behavioral Highlights */}
              <div className="bg-white rounded-xl border border-gray-200 p-6">
                <h3 className="font-semibold text-gray-900 mb-4">Behavioral Response Highlights</h3>
                <div className="space-y-4">
                  {candidateData.transcriptHighlights
                    .filter(h => h.category === 'Behavioral' || h.category === 'Engagement')
                    .map((highlight) => (
                      <div key={highlight.id} className="border border-gray-200 rounded-lg p-4">
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium text-gray-900">{highlight.speaker}</span>
                            <span className="text-sm text-gray-500">• {highlight.time}</span>
                          </div>
                          <span className={`text-xs px-2 py-1 rounded ${
                            highlight.category === 'Behavioral' 
                              ? 'bg-purple-100 text-purple-800' 
                              : 'bg-green-100 text-green-800'
                          }`}>
                            {highlight.category}
                          </span>
                        </div>
                        <p className="text-gray-700 mb-3">{highlight.text}</p>
                        <div className="flex items-start gap-2">
                          <LightBulbIcon className="h-4 w-4 text-blue-600 mt-0.5" />
                          <span className="text-sm text-gray-600">{highlight.analysis}</span>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          )}

          {/* Transcript Tab */}
          {activeTab === 'transcript' && (
            <div className="space-y-6">
              <div className="bg-white rounded-xl border border-gray-200 p-6">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">Interview Transcript</h3>
                    <p className="text-sm text-gray-600">Full conversation with timestamps</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                      <MicrophoneIcon className="h-4 w-4 inline-block mr-2" />
                      Play Audio
                    </button>
                    <button className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50">
                      Download Transcript
                    </button>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="p-4 bg-blue-50 border border-blue-100 rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <VideoCameraIcon className="h-5 w-5 text-blue-600" />
                      <span className="font-medium text-gray-900">Interview Recording Available</span>
                    </div>
                    <p className="text-sm text-gray-600">
                      Recording ID: {candidateData.interview.recordingId} • Duration: {candidateData.interview.duration}
                    </p>
                  </div>

                  {/* Sample Transcript Preview */}
                  <div className="border border-gray-200 rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-4">
                      <ChatBubbleLeftRightIcon className="h-5 w-5 text-gray-600" />
                      <span className="font-medium text-gray-900">Transcript Preview (First 3 exchanges)</span>
                    </div>
                    
                    <div className="space-y-4">
                      <div className="flex gap-3">
                        <div className="flex-shrink-0">
                          <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                            <span className="text-sm font-medium text-blue-600">AI</span>
                          </div>
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-medium text-gray-900">AI Interviewer</span>
                            <span className="text-xs text-gray-500">00:30</span>
                          </div>
                          <p className="text-gray-700">
                            "Hello John! Welcome to your technical interview for the Frontend Developer position..."
                          </p>
                        </div>
                      </div>
                      
                      <div className="flex gap-3">
                        <div className="flex-shrink-0">
                          <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center">
                            <span className="text-sm font-medium text-gray-600">JS</span>
                          </div>
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-medium text-gray-900">John Smith</span>
                            <span className="text-xs text-gray-500">02:15</span>
                          </div>
                          <p className="text-gray-700">
                            "Thank you! I have 3 years of experience with React, working on various projects..."
                          </p>
                        </div>
                      </div>
                    </div>
                    
                    <div className="mt-4 pt-4 border-t border-gray-200">
                      <button className="w-full py-2.5 border border-blue-300 text-blue-600 rounded-lg hover:bg-blue-50">
                        View Full Transcript (11 exchanges)
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Decision Tab */}
          {activeTab === 'decision' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Decision Panel */}
                <div className="bg-white rounded-xl border border-gray-200 p-6 lg:col-span-2">
                  <h3 className="font-semibold text-gray-900 mb-6">Make a Decision</h3>
                  
                  <div className="space-y-6">
                    {/* Decision Options */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <button
                        onClick={() => handleDecision('advance')}
                        className={`p-4 rounded-xl border-2 flex flex-col items-center justify-center ${
                          decision === 'advance'
                            ? 'border-green-500 bg-green-50'
                            : 'border-gray-200 hover:border-green-300'
                        }`}
                      >
                        <CheckCircleIcon className="h-8 w-8 text-green-600 mb-2" />
                        <span className="font-semibold text-gray-900">Advance</span>
                        <span className="text-sm text-gray-600">Proceed to next round</span>
                      </button>
                      
                      <button
                        onClick={() => handleDecision('hold')}
                        className={`p-4 rounded-xl border-2 flex flex-col items-center justify-center ${
                          decision === 'hold'
                            ? 'border-yellow-500 bg-yellow-50'
                            : 'border-gray-200 hover:border-yellow-300'
                        }`}
                      >
                        <PauseCircleIcon className="h-8 w-8 text-yellow-600 mb-2" />
                        <span className="font-semibold text-gray-900">Hold</span>
                        <span className="text-sm text-gray-600">Review with team</span>
                      </button>
                      
                      <button
                        onClick={() => handleDecision('reject')}
                        className={`p-4 rounded-xl border-2 flex flex-col items-center justify-center ${
                          decision === 'reject'
                            ? 'border-red-500 bg-red-50'
                            : 'border-gray-200 hover:border-red-300'
                        }`}
                      >
                        <XCircleIcon className="h-8 w-8 text-red-600 mb-2" />
                        <span className="font-semibold text-gray-900">Reject</span>
                        <span className="text-sm text-gray-600">Not a fit</span>
                      </button>
                    </div>

                    {/* Notes */}
                    <div>
                      <label className="block text-sm font-medium text-gray-900 mb-2">
                        Decision Notes
                      </label>
                      <textarea
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        rows={4}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2"
                        placeholder="Add notes about your decision, feedback for candidate, or follow-up actions..."
                      ></textarea>
                    </div>

                    {/* Next Steps */}
                    <div>
                      <h4 className="font-medium text-gray-900 mb-3">Recommended Next Steps</h4>
                      <div className="space-y-3">
                        {candidateData.nextSteps.map((step, index) => (
                          <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                            <div className="flex items-center gap-3">
                              <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center">
                                <span className="text-xs font-bold text-blue-600">{index + 1}</span>
                              </div>
                              <div>
                                <p className="font-medium text-gray-900">{step.action}</p>
                                <p className="text-sm text-gray-600">Focus: {step.focus}</p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="text-sm text-gray-900">{step.timeline}</p>
                              <p className="text-xs text-gray-600">{step.duration}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex gap-3">
                      <button
                        onClick={handleSaveNotes}
                        className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                      >
                        Save Notes
                      </button>
                      <button className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                        Submit Decision
                      </button>
                    </div>
                  </div>
                </div>

                {/* Decision Summary */}
                <div className="space-y-6">
                  {/* AI Recommendation */}
                  <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl border border-blue-200 p-6">
                    <div className="flex items-center gap-2 mb-3">
                      <SparklesIcon className="h-5 w-5 text-blue-600" />
                      <h3 className="font-semibold text-gray-900">AI Recommendation</h3>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-green-600 mb-2">Advance Candidate</div>
                      <p className="text-sm text-gray-700">
                        Based on performance analysis, this candidate meets all technical requirements and shows strong potential.
                      </p>
                    </div>
                  </div>

                  {/* Similar Candidates */}
                  <div className="bg-white rounded-xl border border-gray-200 p-6">
                    <h3 className="font-semibold text-gray-900 mb-4">Similar Candidates</h3>
                    <div className="space-y-3">
                      {candidateData.similarCandidates.map((candidate) => (
                        <div key={candidate.id} className="p-3 border border-gray-200 rounded-lg">
                          <div className="flex items-center justify-between mb-2">
                            <span className="font-medium text-gray-900">{candidate.name}</span>
                            <span className={`text-xs px-2 py-1 rounded ${getStatusColor(candidate.status)}`}>
                              {candidate.status}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-gray-600">Score: {candidate.score}/100</span>
                            <span className="text-xs text-gray-500">{candidate.stage}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default RecruiterFeedbackDashboard;