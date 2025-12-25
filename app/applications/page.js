// components/AIInterviewFeedbackScreen.js
'use client';

import { useState } from 'react';
import {
  ArrowLeftIcon,
  MagnifyingGlassIcon,
  FunnelIcon,
  UserCircleIcon,
  DocumentTextIcon,
  SparklesIcon,
  CheckCircleIcon,
  XCircleIcon,
  EyeIcon,
  ClockIcon,
  CalendarDaysIcon,
  ChatBubbleLeftRightIcon,
  CodeBracketIcon,
  MicrophoneIcon,
  LightBulbIcon,
  StarIcon,
  ExclamationCircleIcon,
  ArrowTrendingUpIcon,
  AcademicCapIcon,
  Squares2X2Icon,
  ListBulletIcon,
} from '@heroicons/react/24/outline';
import { StarIcon as StarIconSolid } from '@heroicons/react/24/solid';

const AIInterviewFeedbackScreen = () => {
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [viewMode, setViewMode] = useState('grid');

  const jobData = {
    id: 'JOB-2024-001',
    title: 'Senior Frontend Developer',
    department: 'Engineering',
    applicants: 8,
    openPositions: 2,
  };

  const applicants = [
    {
      id: 'CAN-001',
      name: 'John Smith',
      currentRole: 'Frontend Developer',
      experience: '3 years',
      location: 'San Francisco, CA',
      appliedDate: 'Jan 15, 2024',
      status: 'Interviewed',
      resumeFit: 78,
      aiInterviewScore: 82,
      overallScore: 80,
      
      // Detailed AI Interview Feedback
      aiFeedback: {
        overall: "John demonstrated strong technical knowledge with excellent communication skills. His understanding of React concepts was particularly impressive, scoring in the top 20% of candidates.",
        
        technicalAnalysis: {
          score: 88,
          strengths: [
            "Deep understanding of React hooks and lifecycle",
            "Excellent problem-solving approach to coding challenges",
            "Strong knowledge of performance optimization techniques",
            "Good understanding of state management patterns"
          ],
          improvements: [
            "Could explore advanced TypeScript features",
            "Needs more practice with system design questions",
            "Should deepen knowledge of testing strategies"
          ],
          quote: "When asked about React's Virtual DOM, John gave a comprehensive answer covering diffing algorithms and performance benefits."
        },
        
        communicationAnalysis: {
          score: 78,
          strengths: [
            "Clear and structured responses",
            "Good pacing and minimal filler words",
            "Active listening demonstrated throughout",
            "Technical explanations were easy to follow"
          ],
          improvements: [
            "Could use more real-world examples",
            "Should vary tone for emphasis",
            "Can improve storytelling in behavioral answers"
          ],
          quote: "John's explanation of complex concepts was clear and well-structured."
        },
        
        behavioralAnalysis: {
          score: 75,
          strengths: [
            "Provided relevant project examples",
            "Showed good self-awareness",
            "Demonstrated learning from past experiences",
            "Good cultural fit indicators"
          ],
          improvements: [
            "Use STAR method more consistently",
            "Quantify impact in examples",
            "Prepare more diverse behavioral stories"
          ],
          quote: "Shared a good example of overcoming a performance challenge in a dashboard project."
        },
        
        recommendations: [
          "Proceed to technical deep-dive interview",
          "Focus on system design preparation",
          "Consider for React specialist role",
          "Good potential for senior position with mentorship"
        ],
        
        finalVerdict: "Strong candidate with excellent technical foundation. Recommended for next round."
      }
    },
    {
      id: 'CAN-002',
      name: 'Alex Johnson',
      currentRole: 'Senior Frontend Engineer',
      experience: '5 years',
      location: 'New York, NY',
      appliedDate: 'Jan 14, 2024',
      status: 'Interviewed',
      resumeFit: 85,
      aiInterviewScore: 88,
      overallScore: 87,
      
      aiFeedback: {
        overall: "Alex displayed exceptional technical depth and leadership qualities. His system design thinking was particularly strong.",
        
        technicalAnalysis: {
          score: 90,
          strengths: [
            "Expert-level React knowledge",
            "Excellent system design skills",
            "Deep understanding of architecture patterns",
            "Strong mentoring experience demonstrated"
          ],
          improvements: [
            "Could update knowledge on newer React features",
            "Needs exposure to latest testing frameworks"
          ],
          quote: "Provided an outstanding solution to the caching strategy question with multiple trade-off considerations."
        },
        
        communicationAnalysis: {
          score: 82,
          strengths: [
            "Clear leadership communication style",
            "Excellent at explaining complex concepts",
            "Good stakeholder communication examples",
            "Professional and confident delivery"
          ],
          improvements: [
            "Could simplify explanations for non-technical audiences",
            "Should share more team collaboration stories"
          ],
          quote: "Clearly articulated technical decisions and their business impact."
        },
        
        behavioralAnalysis: {
          score: 85,
          strengths: [
            "Strong leadership examples",
            "Excellent team building stories",
            "Good conflict resolution examples",
            "Clear career progression demonstrated"
          ],
          improvements: [
            "Could share more failure and learning stories",
            "Should discuss cross-functional collaboration more"
          ],
          quote: "Shared excellent examples of mentoring junior developers and driving team growth."
        },
        
        recommendations: [
          "Strong candidate for senior role",
          "Consider for technical lead position",
          "Excellent cultural addition",
          "Ready for architecture discussions"
        ],
        
        finalVerdict: "Top-tier candidate ready for senior responsibilities. Highly recommended."
      }
    },
    {
      id: 'CAN-003',
      name: 'Maria Garcia',
      currentRole: 'Frontend Developer',
      experience: '2 years',
      location: 'Austin, TX',
      appliedDate: 'Jan 16, 2024',
      status: 'Interviewed',
      resumeFit: 72,
      aiInterviewScore: 79,
      overallScore: 76,
      
      aiFeedback: {
        overall: "Maria showed excellent communication skills and rapid learning ability. Great team player with solid technical foundation.",
        
        technicalAnalysis: {
          score: 82,
          strengths: [
            "Good understanding of React fundamentals",
            "Quick problem-solving ability",
            "Solid JavaScript knowledge",
            "Good debugging skills demonstrated"
          ],
          improvements: [
            "Needs more advanced pattern experience",
            "Should study architecture patterns",
            "Could benefit from mentorship on complex systems"
          ],
          quote: "Solved the algorithm problem efficiently and discussed multiple approaches."
        },
        
        communicationAnalysis: {
          score: 85,
          strengths: [
            "Excellent clarity in explanations",
            "Great active listening skills",
            "Collaborative communication style",
            "Good at asking clarifying questions"
          ],
          improvements: [
            "Could be more assertive in technical discussions",
            "Should practice technical presentations"
          ],
          quote: "Asked insightful questions about team dynamics and project structure."
        },
        
        behavioralAnalysis: {
          score: 80,
          strengths: [
            "Strong team player demonstrated",
            "Good learning mindset",
            "Adaptable to feedback",
            "Positive and enthusiastic attitude"
          ],
          improvements: [
            "Could share more individual contribution stories",
            "Should quantify achievements more"
          ],
          quote: "Shared a great example of collaborating with designers to improve UI."
        },
        
        recommendations: [
          "Good for mid-level position",
          "Would benefit from mentorship program",
          "Strong cultural fit",
          "Consider for team with growth focus"
        ],
        
        finalVerdict: "Great potential with strong communication skills. Recommended with mentorship."
      }
    },
    {
      id: 'CAN-004',
      name: 'David Chen',
      currentRole: 'Frontend Tech Lead',
      experience: '4 years',
      location: 'Seattle, WA',
      appliedDate: 'Jan 13, 2024',
      status: 'Interviewed',
      resumeFit: 90,
      aiInterviewScore: 91,
      overallScore: 91,
      
      aiFeedback: {
        overall: "Exceptional candidate with both technical depth and leadership experience. Ready for senior architecture role.",
        
        technicalAnalysis: {
          score: 95,
          strengths: [
            "Expert in React performance optimization",
            "Excellent system architecture knowledge",
            "Deep understanding of web vitals and metrics",
            "Strong production debugging experience"
          ],
          improvements: [
            "Could explore newer frameworks for comparison",
            "May benefit from cloud architecture exposure"
          ],
          quote: "Provided detailed architecture for scalable dashboard with real-time updates."
        },
        
        communicationAnalysis: {
          score: 89,
          strengths: [
            "Excellent technical communication",
            "Strong stakeholder management examples",
            "Good at simplifying complex topics",
            "Clear and confident presentation style"
          ],
          improvements: [
            "Could vary communication style for different audiences",
            "Should share more cross-functional stories"
          ],
          quote: "Effectively explained technical debt trade-offs to non-technical stakeholders."
        },
        
        behavioralAnalysis: {
          score: 88,
          strengths: [
            "Strong leadership and mentoring examples",
            "Excellent project management stories",
            "Good conflict resolution skills",
            "Clear vision for team growth"
          ],
          improvements: [
            "Could discuss more about scaling challenges",
            "Should share innovation stories"
          ],
          quote: "Led multiple successful projects with measurable impact on business metrics."
        },
        
        recommendations: [
          "Ready for senior architect role",
          "Excellent for technical leadership position",
          "Strong candidate for team lead",
          "Could mentor other developers"
        ],
        
        finalVerdict: "Exceptional candidate. Top 5% performer. Strongly recommend for senior position."
      }
    },
    {
      id: 'CAN-005',
      name: 'Sarah Wilson',
      currentRole: 'React Developer',
      experience: '3 years',
      location: 'Boston, MA',
      appliedDate: 'Jan 17, 2024',
      status: 'Scheduled',
      resumeFit: 65,
      aiInterviewScore: 0,
      overallScore: 65,
      
      aiFeedback: {
        overall: "Interview scheduled. Resume shows good foundation but needs technical assessment.",
        
        technicalAnalysis: {
          score: 0,
          strengths: ["Resume shows React experience", "Some portfolio projects"],
          improvements: ["Needs technical interview", "Skills assessment pending"],
          quote: "Interview not completed yet"
        },
        
        communicationAnalysis: {
          score: 0,
          strengths: ["Resume shows good education", "Some work experience"],
          improvements: ["Communication skills to be assessed"],
          quote: "Pending interview"
        },
        
        behavioralAnalysis: {
          score: 0,
          strengths: ["Resume shows stability", "Some project variety"],
          improvements: ["Behavioral assessment needed"],
          quote: "Awaiting interview"
        },
        
        recommendations: ["Schedule interview", "Assess technical depth", "Evaluate communication skills"],
        finalVerdict: "Pending interview completion"
      }
    }
  ];

  const filteredApplicants = applicants.filter(applicant => {
    if (searchTerm && !applicant.name.toLowerCase().includes(searchTerm.toLowerCase())) {
      return false;
    }
    
    if (filterStatus !== 'all') {
      if (filterStatus === 'interviewed' && applicant.status !== 'Interviewed') return false;
      if (filterStatus === 'scheduled' && applicant.status !== 'Scheduled') return false;
    }
    
    return true;
  });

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

  const openFeedbackModal = (candidate) => {
    setSelectedCandidate(candidate);
  };

  const closeFeedbackModal = () => {
    setSelectedCandidate(null);
  };

  const getInterviewStatus = (score) => {
    if (score === 0) return 'Not Taken';
    if (score >= 85) return 'Excellent';
    if (score >= 75) return 'Good';
    if (score >= 65) return 'Average';
    return 'Needs Work';
  };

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
                <h1 className="text-sm font-semibold text-gray-900">AI Interview Feedback</h1>
                <p className="text-xs text-gray-500">{jobData.title} • {jobData.applicants} candidates analyzed</p>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <div className="text-right">
                <div className="text-sm font-semibold text-gray-900">AI Analysis Complete</div>
                <div className="text-xs text-gray-600">Powered by GPT-4 Interview Assessment</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex flex-col md:flex-row gap-4">
            {/* Search */}
            <div className="flex-1">
              <div className="relative">
                <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search candidates by name..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            </div>

            {/* Filters */}
            <div className="flex gap-2">
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
              >
                <option value="all">All Candidates</option>
                <option value="interviewed">Interviewed</option>
                <option value="scheduled">Scheduled</option>
              </select>

              <div className="flex border border-gray-300 rounded-lg overflow-hidden">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`px-3 py-2 flex items-center gap-1 ${
                    viewMode === 'grid' ? 'bg-blue-100 text-blue-600' : 'bg-white text-gray-700'
                  }`}
                >
                  <Squares2X2Icon className="h-4 w-4" />
                  Grid
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`px-3 py-2 flex items-center gap-1 ${
                    viewMode === 'list' ? 'bg-blue-100 text-blue-600' : 'bg-white text-gray-700'
                  }`}
                >
                  <ListBulletIcon className="h-4 w-4" />
                  List
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto p-4">
        {/* Summary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <div className="text-2xl font-bold text-gray-900 mb-1">{filteredApplicants.length}</div>
            <div className="text-sm text-gray-600">Candidates</div>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <div className="text-2xl font-bold text-blue-600 mb-1">
              {filteredApplicants.filter(a => a.aiInterviewScore > 0).length}
            </div>
            <div className="text-sm text-gray-600">AI Interviews</div>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <div className="text-2xl font-bold text-green-600 mb-1">
              {filteredApplicants.filter(a => a.aiInterviewScore >= 80).length}
            </div>
            <div className="text-sm text-gray-600">Strong Performers</div>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <div className="text-2xl font-bold text-purple-600 mb-1">
              {jobData.openPositions}
            </div>
            <div className="text-sm text-gray-600">Open Positions</div>
          </div>
        </div>

        {/* Grid View */}
        {viewMode === 'grid' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredApplicants.map((applicant) => (
              <div 
                key={applicant.id} 
                className="bg-white rounded-xl border border-gray-200 hover:shadow-lg transition-all"
              >
                {/* Candidate Header */}
                <div className="p-4 border-b border-gray-200">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center">
                        <UserCircleIcon className="h-6 w-6 text-white" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900">{applicant.name}</h3>
                        <p className="text-xs text-gray-600">{applicant.currentRole}</p>
                      </div>
                    </div>
                    <span className={`text-xs px-2 py-1 rounded ${
                      applicant.status === 'Interviewed' 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-yellow-100 text-yellow-800'
                    }`}>
                      {applicant.status}
                    </span>
                  </div>
                </div>

                {/* Score Cards */}
                <div className="p-4">
                  {/* Overall Score */}
                  <div className="mb-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-gray-900">AI Interview Score</span>
                      {applicant.aiInterviewScore > 0 ? (
                        <div className={`px-2 py-1 rounded-full ${getScoreBgColor(applicant.aiInterviewScore)}`}>
                          <span className={`font-bold ${getScoreColor(applicant.aiInterviewScore)}`}>
                            {applicant.aiInterviewScore}/100
                          </span>
                        </div>
                      ) : (
                        <span className="text-sm text-gray-500">Not taken</span>
                      )}
                    </div>
                    {applicant.aiInterviewScore > 0 && (
                      <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${getScoreColor(applicant.aiInterviewScore).replace('text-', 'bg-')}`}
                          style={{ width: `${applicant.aiInterviewScore}%` }}
                        ></div>
                      </div>
                    )}
                    <p className="text-xs text-gray-600 mt-1">
                      {getInterviewStatus(applicant.aiInterviewScore)}
                    </p>
                  </div>

                  {/* Score Breakdown */}
                  <div className="grid grid-cols-2 gap-3 mb-4">
                    <div className="text-center">
                      <div className="flex items-center justify-center gap-1 mb-1">
                        <DocumentTextIcon className="h-4 w-4 text-blue-500" />
                        <span className="text-xs text-gray-600">Resume Fit</span>
                      </div>
                      <div className={`text-lg font-bold ${getScoreColor(applicant.resumeFit)}`}>
                        {applicant.resumeFit}%
                      </div>
                    </div>
                    
                    <div className="text-center">
                      <div className="flex items-center justify-center gap-1 mb-1">
                        <SparklesIcon className="h-4 w-4 text-purple-500" />
                        <span className="text-xs text-gray-600">AI Interview</span>
                      </div>
                      <div className={`text-lg font-bold ${applicant.aiInterviewScore > 0 ? getScoreColor(applicant.aiInterviewScore) : 'text-gray-400'}`}>
                        {applicant.aiInterviewScore > 0 ? `${applicant.aiInterviewScore}%` : 'N/A'}
                      </div>
                    </div>
                  </div>

                  {/* AI Feedback Preview */}
                  <div className="mb-4">
                    <div className="flex items-center gap-2 mb-2">
                      <LightBulbIcon className="h-4 w-4 text-blue-500" />
                      <span className="text-sm font-medium text-gray-900">AI Insight</span>
                    </div>
                    <p className="text-sm text-gray-600 line-clamp-2">
                      {applicant.aiFeedback.overall}
                    </p>
                  </div>

                  {/* Action Button */}
                  <button
                    onClick={() => openFeedbackModal(applicant)}
                    className="w-full py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center justify-center gap-2"
                  >
                    <EyeIcon className="h-4 w-4" />
                    View AI Analysis
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* List View */}
        {viewMode === 'list' && (
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="text-left py-4 px-4 text-sm font-semibold text-gray-900">Candidate</th>
                  <th className="text-left py-4 px-4 text-sm font-semibold text-gray-900">Resume Fit</th>
                  <th className="text-left py-4 px-4 text-sm font-semibold text-gray-900">AI Interview</th>
                  <th className="text-left py-4 px-4 text-sm font-semibold text-gray-900">Overall</th>
                  <th className="text-left py-4 px-4 text-sm font-semibold text-gray-900">AI Feedback Summary</th>
                  <th className="text-left py-4 px-4 text-sm font-semibold text-gray-900">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredApplicants.map((applicant) => (
                  <tr key={applicant.id} className="border-b border-gray-200 hover:bg-gray-50">
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center">
                          <UserCircleIcon className="h-5 w-5 text-white" />
                        </div>
                        <div>
                          <p className="font-semibold text-gray-900">{applicant.name}</p>
                          <p className="text-sm text-gray-600">{applicant.currentRole}</p>
                          <p className="text-xs text-gray-500">{applicant.experience} • {applicant.location}</p>
                        </div>
                      </div>
                    </td>
                    
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-2">
                        <div className={`px-3 py-1 rounded ${getScoreBgColor(applicant.resumeFit)}`}>
                          <span className={`font-bold ${getScoreColor(applicant.resumeFit)}`}>
                            {applicant.resumeFit}%
                          </span>
                        </div>
                      </div>
                    </td>
                    
                    <td className="py-4 px-4">
                      {applicant.aiInterviewScore > 0 ? (
                        <div className="flex items-center gap-2">
                          <div className={`px-3 py-1 rounded ${getScoreBgColor(applicant.aiInterviewScore)}`}>
                            <span className={`font-bold ${getScoreColor(applicant.aiInterviewScore)}`}>
                              {applicant.aiInterviewScore}%
                            </span>
                          </div>
                          <span className="text-sm text-gray-600">{getInterviewStatus(applicant.aiInterviewScore)}</span>
                        </div>
                      ) : (
                        <span className="text-sm text-gray-500">Scheduled</span>
                      )}
                    </td>
                    
                    <td className="py-4 px-4">
                      <div className={`px-3 py-1 rounded ${getScoreBgColor(applicant.overallScore)}`}>
                        <span className={`font-bold ${getScoreColor(applicant.overallScore)}`}>
                          {applicant.overallScore}/100
                        </span>
                      </div>
                    </td>
                    
                    <td className="py-4 px-4">
                      <p className="text-sm text-gray-600 line-clamp-2 max-w-md">
                        {applicant.aiFeedback.overall}
                      </p>
                    </td>
                    
                    <td className="py-4 px-4">
                      <button
                        onClick={() => openFeedbackModal(applicant)}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
                      >
                        <EyeIcon className="h-4 w-4" />
                        View Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Empty State */}
        {filteredApplicants.length === 0 && (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <SparklesIcon className="h-8 w-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No candidates found</h3>
            <p className="text-gray-600">Try adjusting your search filters</p>
          </div>
        )}
      </div>

      {/* AI Feedback Modal */}
      {selectedCandidate && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              {/* Modal Header */}
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center">
                    <UserCircleIcon className="h-7 w-7 text-white" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-gray-900">{selectedCandidate.name}</h2>
                    <p className="text-sm text-gray-600">{selectedCandidate.currentRole} • AI Interview Analysis</p>
                  </div>
                </div>
                <button
                  onClick={closeFeedbackModal}
                  className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg"
                >
                  <XCircleIcon className="h-5 w-5" />
                </button>
              </div>

              {/* Score Overview */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                <div className="bg-white border border-blue-200 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <DocumentTextIcon className="h-5 w-5 text-blue-500" />
                    <span className="font-medium text-gray-900">Resume Fit Score</span>
                  </div>
                  <div className={`text-3xl font-bold ${getScoreColor(selectedCandidate.resumeFit)}`}>
                    {selectedCandidate.resumeFit}%
                  </div>
                  <p className="text-sm text-gray-600 mt-2">Based on experience, skills, and portfolio match</p>
                </div>

                <div className="bg-gradient-to-r from-purple-50 to-pink-50 border border-purple-200 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <SparklesIcon className="h-5 w-5 text-purple-500" />
                    <span className="font-medium text-gray-900">AI Interview Score</span>
                  </div>
                  <div className={`text-3xl font-bold ${getScoreColor(selectedCandidate.aiInterviewScore)}`}>
                    {selectedCandidate.aiInterviewScore}%
                  </div>
                  <p className="text-sm text-gray-600 mt-2">Technical, communication, and behavioral assessment</p>
                </div>

                <div className="bg-gradient-to-r from-blue-50 to-purple-50 border border-blue-200 rounded-xl p-4">
                  <div className="font-medium text-gray-900 mb-2">Overall Assessment</div>
                  <div className={`text-3xl font-bold ${getScoreColor(selectedCandidate.overallScore)}`}>
                    {selectedCandidate.overallScore}/100
                  </div>
                  <div className="flex items-center gap-1 mt-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <StarIconSolid
                        key={star}
                        className={`h-5 w-5 ${
                          star <= Math.floor(selectedCandidate.overallScore / 20)
                            ? 'text-yellow-500'
                            : 'text-gray-300'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Overall AI Feedback */}
              <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl border border-blue-200 p-5 mb-6">
                <div className="flex items-start gap-3">
                  <SparklesIcon className="h-6 w-6 text-blue-600 mt-0.5" />
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">AI Interview Analysis Summary</h3>
                    <p className="text-gray-700 leading-relaxed">{selectedCandidate.aiFeedback.overall}</p>
                  </div>
                </div>
              </div>

              {/* Detailed Analysis Sections */}
              <div className="space-y-6">
                {/* Technical Analysis */}
                <div className="bg-white rounded-xl border border-gray-200 p-5">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <CodeBracketIcon className="h-5 w-5 text-blue-600" />
                      <h4 className="font-semibold text-gray-900">Technical Skills Analysis</h4>
                    </div>
                    <div className={`px-3 py-1 rounded-full ${getScoreBgColor(selectedCandidate.aiFeedback.technicalAnalysis.score)}`}>
                      <span className={`font-bold ${getScoreColor(selectedCandidate.aiFeedback.technicalAnalysis.score)}`}>
                        {selectedCandidate.aiFeedback.technicalAnalysis.score}/100
                      </span>
                    </div>
                  </div>

                  <div className="mb-4">
                    <p className="text-sm text-gray-600 mb-3 italic">"{selectedCandidate.aiFeedback.technicalAnalysis.quote}"</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <h5 className="font-medium text-green-700 mb-2">Strengths</h5>
                      <ul className="space-y-2">
                        {selectedCandidate.aiFeedback.technicalAnalysis.strengths.map((strength, index) => (
                          <li key={index} className="flex items-start gap-2">
                            <CheckCircleIcon className="h-4 w-4 text-green-500 mt-0.5" />
                            <span className="text-sm text-gray-700">{strength}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h5 className="font-medium text-yellow-700 mb-2">Areas for Improvement</h5>
                      <ul className="space-y-2">
                        {selectedCandidate.aiFeedback.technicalAnalysis.improvements.map((item, index) => (
                          <li key={index} className="flex items-start gap-2">
                            <LightBulbIcon className="h-4 w-4 text-yellow-500 mt-0.5" />
                            <span className="text-sm text-gray-700">{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>

                {/* Communication Analysis */}
                <div className="bg-white rounded-xl border border-gray-200 p-5">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <ChatBubbleLeftRightIcon className="h-5 w-5 text-blue-600" />
                      <h4 className="font-semibold text-gray-900">Communication Analysis</h4>
                    </div>
                    <div className={`px-3 py-1 rounded-full ${getScoreBgColor(selectedCandidate.aiFeedback.communicationAnalysis.score)}`}>
                      <span className={`font-bold ${getScoreColor(selectedCandidate.aiFeedback.communicationAnalysis.score)}`}>
                        {selectedCandidate.aiFeedback.communicationAnalysis.score}/100
                      </span>
                    </div>
                  </div>

                  <div className="mb-4">
                    <p className="text-sm text-gray-600 mb-3 italic">"{selectedCandidate.aiFeedback.communicationAnalysis.quote}"</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <h5 className="font-medium text-green-700 mb-2">Strengths</h5>
                      <ul className="space-y-2">
                        {selectedCandidate.aiFeedback.communicationAnalysis.strengths.map((strength, index) => (
                          <li key={index} className="flex items-start gap-2">
                            <CheckCircleIcon className="h-4 w-4 text-green-500 mt-0.5" />
                            <span className="text-sm text-gray-700">{strength}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h5 className="font-medium text-yellow-700 mb-2">Areas for Improvement</h5>
                      <ul className="space-y-2">
                        {selectedCandidate.aiFeedback.communicationAnalysis.improvements.map((item, index) => (
                          <li key={index} className="flex items-start gap-2">
                            <LightBulbIcon className="h-4 w-4 text-yellow-500 mt-0.5" />
                            <span className="text-sm text-gray-700">{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>

                {/* Behavioral Analysis */}
                <div className="bg-white rounded-xl border border-gray-200 p-5">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <AcademicCapIcon className="h-5 w-5 text-blue-600" />
                      <h4 className="font-semibold text-gray-900">Behavioral Analysis</h4>
                    </div>
                    <div className={`px-3 py-1 rounded-full ${getScoreBgColor(selectedCandidate.aiFeedback.behavioralAnalysis.score)}`}>
                      <span className={`font-bold ${getScoreColor(selectedCandidate.aiFeedback.behavioralAnalysis.score)}`}>
                        {selectedCandidate.aiFeedback.behavioralAnalysis.score}/100
                      </span>
                    </div>
                  </div>

                  <div className="mb-4">
                    <p className="text-sm text-gray-600 mb-3 italic">"{selectedCandidate.aiFeedback.behavioralAnalysis.quote}"</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <h5 className="font-medium text-green-700 mb-2">Strengths</h5>
                      <ul className="space-y-2">
                        {selectedCandidate.aiFeedback.behavioralAnalysis.strengths.map((strength, index) => (
                          <li key={index} className="flex items-start gap-2">
                            <CheckCircleIcon className="h-4 w-4 text-green-500 mt-0.5" />
                            <span className="text-sm text-gray-700">{strength}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h5 className="font-medium text-yellow-700 mb-2">Areas for Improvement</h5>
                      <ul className="space-y-2">
                        {selectedCandidate.aiFeedback.behavioralAnalysis.improvements.map((item, index) => (
                          <li key={index} className="flex items-start gap-2">
                            <LightBulbIcon className="h-4 w-4 text-yellow-500 mt-0.5" />
                            <span className="text-sm text-gray-700">{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>

                {/* Recommendations */}
                <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl border border-green-200 p-5">
                  <div className="flex items-center gap-2 mb-4">
                    <ArrowTrendingUpIcon className="h-5 w-5 text-green-600" />
                    <h4 className="font-semibold text-gray-900">AI Recommendations</h4>
                  </div>
                  <ul className="space-y-3">
                    {selectedCandidate.aiFeedback.recommendations.map((rec, index) => (
                      <li key={index} className="flex items-start gap-3">
                        <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                          <span className="text-sm font-bold text-green-600">{index + 1}</span>
                        </div>
                        <span className="text-gray-700">{rec}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Final Verdict */}
                <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl text-white p-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-lg font-bold mb-2">AI Final Verdict</h4>
                      <p className="text-blue-100">{selectedCandidate.aiFeedback.finalVerdict}</p>
                    </div>
                    <div className="text-right">
                      <div className="text-3xl font-bold">{selectedCandidate.overallScore}/100</div>
                      <div className="text-sm text-blue-200">Confidence Score: 94%</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-8 pt-6 border-t border-gray-200">
                <div className="flex justify-between">
                  <button className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50">
                    Download Full Report
                  </button>
                  <div className="flex gap-3">
                    <button className="px-6 py-3 border border-red-300 text-red-600 rounded-lg hover:bg-red-50">
                      Reject Candidate
                    </button>
                    <button className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700">
                      Advance to Next Round
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AIInterviewFeedbackScreen;