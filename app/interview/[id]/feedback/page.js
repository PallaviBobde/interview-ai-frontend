// For candidate

// components/DetailedTextFeedback.js
'use client';

import { useState } from 'react';
import {
  ArrowLeftIcon,
  SparklesIcon,
  CheckCircleIcon,
  LightBulbIcon,
  ChatBubbleLeftRightIcon,
  StarIcon,
  ArrowDownTrayIcon,
  DocumentTextIcon,
  AcademicCapIcon,
  TrophyIcon,
  FaceSmileIcon,
} from '@heroicons/react/24/outline';

const DetailedTextFeedback = () => {
  const [activeTab, setActiveTab] = useState('summary');

  // Comprehensive AI-generated feedback with detailed text
  const feedback = {
    overall: {
      score: 82,
      status: "Strong Performance - Selected for Next Round",
      verdict: "Based on our AI analysis, you have demonstrated excellent technical proficiency combined with good communication skills that align well with the role requirements.",
      summary: "Your interview performance shows a strong foundation in frontend development with particular expertise in React and modern JavaScript. The AI analysis indicates you're in the top 30% of candidates we've interviewed for similar positions.",
      strengthsHighlight: "What stood out was your clear explanation of complex concepts and your systematic approach to problem-solving. You maintained good composure throughout the interview.",
    },
    
    detailedAnalysis: {
      technical: {
        score: 88,
        analysis: "Your technical knowledge is impressive. You demonstrated a deep understanding of React's core concepts, including the Virtual DOM, hooks, and component lifecycle. Your explanation of performance optimization techniques was particularly strong. However, there's room to expand your knowledge of advanced patterns like render props and higher-order components.",
        conceptsMastered: [
          "Virtual DOM and reconciliation process",
          "React hooks (useState, useEffect, custom hooks)",
          "Component lifecycle and optimization",
          "State management approaches",
        ],
        areasToDeepen: [
          "Advanced React patterns and composition",
          "Server-side rendering implementations",
          "Testing strategies and best practices",
        ],
      },
      
      communication: {
        score: 78,
        analysis: "You communicated your thoughts clearly and structured your answers well. Your explanations were logical and easy to follow. The AI detected good pacing in your responses, with appropriate pauses for emphasis. To improve further, try incorporating more real-world examples and analogies when explaining technical concepts to non-technical stakeholders.",
        strengths: [
          "Clear articulation of complex topics",
          "Good structure in responses",
          "Appropriate technical vocabulary",
          "Active listening demonstrated",
        ],
        improvements: [
          "Add more storytelling elements to explanations",
          "Practice varying tone and pace for emphasis",
          "Include more specific project examples",
        ],
      },
      
      problemSolving: {
        score: 85,
        analysis: "Your problem-solving approach is methodical and logical. You break down problems effectively and consider multiple approaches before settling on a solution. The coding exercise demonstrated good attention to edge cases and optimization considerations. For even stronger performance, practice discussing trade-offs between different solutions more explicitly.",
        methodology: [
          "Systematic approach to breaking down problems",
          "Consideration of edge cases and constraints",
          "Logical progression through solutions",
          "Good debugging thought process",
        ],
        nextLevel: [
          "Discuss time/space complexity more explicitly",
          "Explain trade-offs between different approaches",
          "Practice whiteboarding complex systems",
        ],
      },
      
      behavioral: {
        score: 75,
        analysis: "You provided relevant examples from your experience and demonstrated good self-awareness about your strengths and areas for growth. Your answers showed authenticity and reflection. To strengthen this area further, work on quantifying the impact of your contributions and using the STAR method more consistently to structure your responses.",
        effectiveElements: [
          "Authentic personal examples shared",
          "Good self-awareness demonstrated",
          "Shows learning from past experiences",
          "Cultural fit alignment evident",
        ],
        enhancementTips: [
          "Use the STAR method more consistently",
          "Quantify results and impact in examples",
          "Prepare more diverse behavioral examples",
          "Practice storytelling techniques",
        ],
      },
    },
    
    questionAnalysis: [
      {
        question: "Can you explain how React's Virtual DOM works and why it improves performance?",
        yourResponse: "I explained that the Virtual DOM is a lightweight representation of the real DOM, and React uses it to minimize direct DOM manipulations by comparing virtual trees and updating only what changed.",
        aiFeedback: "This was an excellent answer that covered the core concept accurately. You correctly identified the performance benefits and demonstrated good understanding of the diffing algorithm. Your explanation was clear and technically accurate.",
        detailedAssessment: "You scored well because you not only explained what the Virtual DOM is but also correctly identified how it improves performance through batching updates and minimizing DOM operations. This shows both conceptual understanding and practical knowledge of React's architecture.",
        improvementSuggestion: "To take this answer to the next level, you could mention specific React features like keys for list optimization, the reconciliation process in detail, or how React Fiber improved the Virtual DOM implementation.",
        score: 9,
      },
      {
        question: "Write a function to find the most frequent character in a string",
        yourResponse: "I suggested creating a frequency map using an object, iterating through the string, and then finding the character with the maximum frequency.",
        aiFeedback: "Good approach and implementation. You identified the optimal solution and considered edge cases like empty strings and tie-breaking scenarios.",
        detailedAssessment: "Your solution demonstrates solid understanding of basic data structures and algorithmic thinking. The hash map approach you suggested is efficient with O(n) time complexity, which is optimal for this problem. You also showed awareness of edge cases.",
        improvementSuggestion: "Consider discussing alternative approaches (like sorting first) and their trade-offs. Also, practice writing the complete implementation with error handling for production-ready code.",
        score: 8,
      },
      {
        question: "Tell me about a time you faced a significant technical challenge and how you overcame it",
        yourResponse: "I described a project where we had performance issues with a large dataset and implemented virtualization and memoization to solve it.",
        aiFeedback: "Good example that's relevant to the role. You demonstrated problem-solving skills and technical knowledge. The solution was appropriate and showed learning.",
        detailedAssessment: "This answer shows you can identify technical challenges and implement appropriate solutions. You used specific technical terms correctly and described a realistic scenario. The impact of your solution was clear.",
        improvementSuggestion: "Structure this using the STAR method more explicitly. Quantify the impact (e.g., 'improved performance by 60%' or 'reduced load time from 5s to 1s'). Add more details about collaboration and learning.",
        score: 7,
      },
    ],
    
    growthRecommendations: {
      shortTerm: [
        "Practice explaining complex technical concepts to non-technical audiences. Record yourself explaining a concept like 'Virtual DOM' as if to a project manager, then review for clarity and simplicity.",
        "Complete 3-5 medium difficulty algorithm problems on platforms like LeetCode, focusing on optimization and edge case consideration. Time yourself to improve speed while maintaining accuracy.",
        "Prepare 5 detailed project stories using the STAR method. For each, quantify results and impact. Practice delivering these in under 2 minutes each.",
      ],
      
      mediumTerm: [
        "Deep dive into React's advanced features: Study Concurrent React, Server Components, and Suspense. Build small projects implementing these features to gain practical understanding.",
        "Improve system design skills: Study common frontend architecture patterns and practice designing scalable applications. Focus on state management, data flow, and performance optimization.",
        "Enhance soft skills: Participate in mock interviews focusing on behavioral questions. Work on storytelling techniques and improving your narrative structure for technical accomplishments.",
      ],
      
      resources: [
        "Book: 'React Explained' by Zac Gordon - Excellent for deepening React knowledge",
        "Course: 'Advanced React Patterns' on Frontend Masters",
        "Practice: Daily coding challenges on Codewars or HackerRank",
        "Community: Join React Discord channels for peer learning",
      ],
    },
    
    nextSteps: {
      immediate: "You have been selected for the next round: a technical deep-dive interview with our lead engineer. This will focus on system design and architecture decisions.",
      preparationTimeline: [
        "Next 2 days: Review advanced React concepts and patterns",
        "Day 3-4: Practice system design questions and whiteboarding",
        "Day 5: Mock interview focusing on behavioral questions",
        "Day 6: Research our company's tech stack and recent projects",
        "Day 7: Final review and relaxation before interview",
      ],
      successTips: [
        "Prepare 3-4 questions about team structure and engineering culture",
        "Review your own code from past projects to discuss design decisions",
        "Practice explaining your thought process out loud while solving problems",
        "Get good rest before the interview - cognitive performance improves with proper sleep",
      ],
    },
    
    finalThoughts: "You have strong fundamentals and good communication skills. With focused preparation on the areas identified, you're well-positioned to succeed in the next round. Remember that interviews are not just about proving what you know, but also about demonstrating how you think and learn.",
  };

  const getScoreColor = (score) => {
    if (score >= 85) return 'text-green-600';
    if (score >= 75) return 'text-blue-600';
    return 'text-yellow-600';
  };

  const getScoreBgColor = (score) => {
    if (score >= 85) return 'bg-green-100';
    if (score >= 75) return 'bg-blue-100';
    return 'bg-yellow-100';
  };

  const tabs = [
    { id: 'summary', name: 'Executive Summary', icon: DocumentTextIcon },
    { id: 'analysis', name: 'Detailed Analysis', icon: SparklesIcon },
    { id: 'questions', name: 'Question Breakdown', icon: ChatBubbleLeftRightIcon },
    { id: 'growth', name: 'Growth Plan', icon: AcademicCapIcon },
    { id: 'next', name: 'Next Steps', icon: TrophyIcon },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <button
              onClick={() => window.history.back()}
              className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg"
            >
              <ArrowLeftIcon className="h-5 w-5" />
            </button>
            <div className="text-center">
              <div className="flex items-center justify-center gap-2 mb-1">
                <SparklesIcon className="h-5 w-5 text-blue-600" />
                <h1 className="text-lg font-semibold text-gray-900">Comprehensive Interview Feedback</h1>
              </div>
              <p className="text-sm text-gray-600">AI-Powered Detailed Analysis</p>
            </div>
            <button className="p-2 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-lg">
              <ArrowDownTrayIcon className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Score Banner */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white">
        <div className="max-w-4xl mx-auto px-4 py-6">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-3">
                <TrophyIcon className="h-6 w-6" />
                <span className="text-xl font-bold">Interview Analysis Report</span>
              </div>
              <p className="text-blue-100 mb-4 leading-relaxed">
                {feedback.overall.verdict}
              </p>
              <div className="flex items-center gap-6">
                <div>
                  <div className="text-4xl font-bold">{feedback.overall.score}/100</div>
                  <div className="text-sm text-blue-200">Overall Performance Score</div>
                </div>
                {/* <div className="h-10 w-px bg-blue-400"></div> */}
                {/* <div className="flex-1">
                  <p className="text-sm text-blue-100">{feedback.overall.status}</p>
                </div> */}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto p-4">
        {/* Tabs */}
        <div className="mb-6">
          <div className="flex overflow-x-auto border-b border-gray-200">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-4 py-3 font-medium text-sm whitespace-nowrap ${
                    activeTab === tab.id
                      ? 'border-b-2 border-blue-500 text-blue-600'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {tab.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Executive Summary Tab */}
        {activeTab === 'summary' && (
          <div className="space-y-6">
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Overall Assessment</h2>
              <p className="text-gray-700 leading-relaxed mb-4">
                {feedback.overall.summary}
              </p>
              <p className="text-gray-700 leading-relaxed">
                {feedback.overall.strengthsHighlight}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white rounded-xl border border-gray-200 p-6">
                <h3 className="font-semibold text-gray-900 mb-4">Key Strengths Identified</h3>
                <ul className="space-y-3">
                  <li className="flex items-start gap-2">
                    <CheckCircleIcon className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
                    <span className="text-gray-700">Strong technical foundation in React and modern JavaScript</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircleIcon className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
                    <span className="text-gray-700">Clear and structured communication style</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircleIcon className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
                    <span className="text-gray-700">Methodical problem-solving approach</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircleIcon className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
                    <span className="text-gray-700">Good time management and composure under pressure</span>
                  </li>
                </ul>
              </div>

              <div className="bg-white rounded-xl border border-gray-200 p-6">
                <h3 className="font-semibold text-gray-900 mb-4">Primary Areas for Development</h3>
                <ul className="space-y-3">
                  <li className="flex items-start gap-2">
                    <LightBulbIcon className="h-5 w-5 text-blue-500 flex-shrink-0 mt-0.5" />
                    <span className="text-gray-700">Deepen knowledge of advanced React patterns and architecture</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <LightBulbIcon className="h-5 w-5 text-blue-500 flex-shrink-0 mt-0.5" />
                    <span className="text-gray-700">Enhance storytelling in behavioral responses with quantified results</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <LightBulbIcon className="h-5 w-5 text-blue-500 flex-shrink-0 mt-0.5" />
                    <span className="text-gray-700">Practice discussing trade-offs and architectural decisions more explicitly</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <LightBulbIcon className="h-5 w-5 text-blue-500 flex-shrink-0 mt-0.5" />
                    <span className="text-gray-700">Improve speed on algorithmic problems while maintaining accuracy</span>
                  </li>
                </ul>
              </div>
            </div>

            <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl border border-blue-200 p-6">
              <div className="flex items-start gap-3">
                <FaceSmileIcon className="h-6 w-6 text-blue-600 flex-shrink-0" />
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">AI Analysis Insight</h3>
                  <p className="text-gray-700 leading-relaxed">
                    Based on our analysis of thousands of interviews, candidates with your profile typically see a 40% improvement in subsequent interview rounds when they focus on the development areas identified above. Your technical foundation is strong, and with targeted practice on communication and advanced concepts, you're well-positioned for success.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Detailed Analysis Tab */}
        {activeTab === 'analysis' && (
          <div className="space-y-6">
            {Object.entries(feedback.detailedAnalysis).map(([category, data]) => (
              <div key={category} className="bg-white rounded-xl border border-gray-200 p-6">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 capitalize">
                      {category.replace(/([A-Z])/g, ' $1')} Analysis
                    </h3>
                    <div className="flex items-center gap-2 mt-1">
                      <div className={`px-3 py-1 rounded-full ${getScoreBgColor(data.score)}`}>
                        <span className={`font-bold ${getScoreColor(data.score)}`}>
                          {data.score}/100
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mb-4">
                  <p className="text-gray-700 leading-relaxed">{data.analysis}</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
                  <div>
                    <h4 className="font-medium text-gray-900 mb-3">Strengths & Mastery</h4>
                    <ul className="space-y-2">
                      {data.conceptsMastered?.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <CheckCircleIcon className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                          <span className="text-sm text-gray-700">{item}</span>
                        </li>
                      ))}
                      {data.strengths?.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <CheckCircleIcon className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                          <span className="text-sm text-gray-700">{item}</span>
                        </li>
                      ))}
                      {data.methodology?.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <CheckCircleIcon className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                          <span className="text-sm text-gray-700">{item}</span>
                        </li>
                      ))}
                      {data.effectiveElements?.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <CheckCircleIcon className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                          <span className="text-sm text-gray-700">{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h4 className="font-medium text-gray-900 mb-3">Areas for Development</h4>
                    <ul className="space-y-2">
                      {data.areasToDeepen?.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <LightBulbIcon className="h-4 w-4 text-blue-500 mt-0.5 flex-shrink-0" />
                          <span className="text-sm text-gray-700">{item}</span>
                        </li>
                      ))}
                      {data.improvements?.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <LightBulbIcon className="h-4 w-4 text-blue-500 mt-0.5 flex-shrink-0" />
                          <span className="text-sm text-gray-700">{item}</span>
                        </li>
                      ))}
                      {data.nextLevel?.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <LightBulbIcon className="h-4 w-4 text-blue-500 mt-0.5 flex-shrink-0" />
                          <span className="text-sm text-gray-700">{item}</span>
                        </li>
                      ))}
                      {data.enhancementTips?.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <LightBulbIcon className="h-4 w-4 text-blue-500 mt-0.5 flex-shrink-0" />
                          <span className="text-sm text-gray-700">{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Question Breakdown Tab */}
        {activeTab === 'questions' && (
          <div className="space-y-6">
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <div className="flex items-center gap-3 mb-6">
                <ChatBubbleLeftRightIcon className="h-6 w-6 text-blue-600" />
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Detailed Question Analysis</h3>
                  <p className="text-sm text-gray-600">AI evaluation of your responses with improvement suggestions</p>
                </div>
              </div>

              <div className="space-y-8">
                {feedback.questionAnalysis.map((item, index) => (
                  <div key={index} className="border border-gray-200 rounded-xl p-6">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-sm font-medium text-gray-500">Question {index + 1}</span>
                          <div className={`px-3 py-1 rounded-full ${getScoreBgColor(item.score * 10)}`}>
                            <span className={`font-bold ${getScoreColor(item.score * 10)}`}>
                              {item.score}/10
                            </span>
                          </div>
                        </div>
                        <h4 className="text-lg font-medium text-gray-900">{item.question}</h4>
                      </div>
                    </div>

                    <div className="mb-6">
                      <h5 className="font-medium text-gray-900 mb-2">Your Response Summary:</h5>
                      <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                        <p className="text-gray-700">{item.yourResponse}</p>
                      </div>
                    </div>

                    <div className="mb-6">
                      <h5 className="font-medium text-gray-900 mb-2">AI Feedback:</h5>
                      <p className="text-gray-700 leading-relaxed">{item.aiFeedback}</p>
                    </div>

                    <div className="mb-6">
                      <h5 className="font-medium text-gray-900 mb-2">Detailed Assessment:</h5>
                      <p className="text-gray-700 leading-relaxed">{item.detailedAssessment}</p>
                    </div>

                    <div className="bg-blue-50 border border-blue-100 rounded-lg p-5">
                      <div className="flex items-start gap-3">
                        <LightBulbIcon className="h-5 w-5 text-blue-600 flex-shrink-0" />
                        <div>
                          <h5 className="font-medium text-blue-900 mb-2">How to Improve This Answer:</h5>
                          <p className="text-blue-800 leading-relaxed">{item.improvementSuggestion}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Growth Plan Tab */}
        {activeTab === 'growth' && (
          <div className="space-y-6">
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <div className="flex items-center gap-3 mb-6">
                <AcademicCapIcon className="h-6 w-6 text-blue-600" />
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Personalized Growth Plan</h3>
                  <p className="text-sm text-gray-600">AI-generated roadmap for skill development</p>
                </div>
              </div>

              <div className="space-y-8">
                <div>
                  <h4 className="font-semibold text-gray-900 mb-4">Short-Term Actions (Next 2 Weeks)</h4>
                  <div className="space-y-4">
                    {feedback.growthRecommendations.shortTerm.map((action, index) => (
                      <div key={index} className="flex items-start gap-3 p-4 bg-gray-50 rounded-lg">
                        <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                          <span className="text-sm font-bold text-blue-600">{index + 1}</span>
                        </div>
                        <p className="text-gray-700 leading-relaxed">{action}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="font-semibold text-gray-900 mb-4">Medium-Term Development (1-3 Months)</h4>
                  <div className="space-y-4">
                    {feedback.growthRecommendations.mediumTerm.map((action, index) => (
                      <div key={index} className="flex items-start gap-3 p-4 bg-blue-50 rounded-lg">
                        <div className="w-6 h-6 bg-blue-600 rounded-full flex items-center justify-center flex-shrink-0">
                          <span className="text-sm font-bold text-white">{index + 1}</span>
                        </div>
                        <p className="text-gray-700 leading-relaxed">{action}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="font-semibold text-gray-900 mb-4">Recommended Resources</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {feedback.growthRecommendations.resources.map((resource, index) => (
                      <div key={index} className="border border-gray-200 rounded-lg p-4 hover:border-blue-300 transition-colors">
                        <div className="flex items-center gap-2 mb-2">
                          <StarIcon className="h-4 w-4 text-yellow-500" />
                          <span className="font-medium text-gray-900">Resource {index + 1}</span>
                        </div>
                        <p className="text-gray-700">{resource}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Next Steps Tab */}
        {activeTab === 'next' && (
          <div className="space-y-6">
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <div className="flex items-center gap-3 mb-6">
                <TrophyIcon className="h-6 w-6 text-blue-600" />
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Next Interview Preparation</h3>
                  <p className="text-sm text-gray-600">Roadmap for your upcoming technical interview</p>
                </div>
              </div>

              <div className="space-y-6">
                <div>
                  <h4 className="font-semibold text-gray-900 mb-3">Interview Status</h4>
                  <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl p-5">
                    <p className="text-gray-700 leading-relaxed">{feedback.nextSteps.immediate}</p>
                  </div>
                </div>

                <div>
                  <h4 className="font-semibold text-gray-900 mb-4">7-Day Preparation Timeline</h4>
                  <div className="space-y-3">
                    {feedback.nextSteps.preparationTimeline.map((day, index) => (
                      <div key={index} className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg">
                        <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                          <span className="text-sm font-bold text-blue-600">Day {index + 1}</span>
                        </div>
                        <p className="text-gray-700">{day}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="font-semibold text-gray-900 mb-4">Success Tips from AI Analysis</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {feedback.nextSteps.successTips.map((tip, index) => (
                      <div key={index} className="border border-gray-200 rounded-lg p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <SparklesIcon className="h-4 w-4 text-blue-500" />
                          <span className="font-medium text-gray-900">Tip {index + 1}</span>
                        </div>
                        <p className="text-gray-700">{tip}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl border border-blue-200 p-6">
                  <h4 className="font-semibold text-gray-900 mb-3">Final Thoughts</h4>
                  <p className="text-gray-700 leading-relaxed">{feedback.finalThoughts}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="mt-8 flex flex-col sm:flex-row gap-3">
          <button className="flex-1 py-3 bg-gradient-to-r from-blue-500 to-purple-500 text-white font-medium rounded-lg hover:opacity-90">
            Download Full Report (PDF)
          </button>
          <button className="flex-1 py-3 border border-blue-300 text-blue-600 font-medium rounded-lg hover:bg-blue-50">
            Schedule Coaching Session
          </button>
          <button className="flex-1 py-3 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50">
            View More Resources
          </button>
        </div>

        {/* AI Disclaimer */}
        <div className="mt-6 p-4 bg-gray-50 rounded-lg border border-gray-200">
          <div className="flex items-start gap-2">
            <SparklesIcon className="h-5 w-5 text-gray-400 mt-0.5 flex-shrink-0" />
            <p className="text-sm text-gray-600">
              This comprehensive feedback is generated by our AI analysis system based on your interview performance. 
              The insights and recommendations are designed to help you understand your strengths and areas for development. 
              Use this as a roadmap for your interview preparation journey.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DetailedTextFeedback;