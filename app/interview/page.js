// components/AIInterview.js
'use client';

import { useState, useEffect, useRef } from 'react';
import {
  CheckCircleIcon,
  ClockIcon,
  VideoCameraIcon,
  MicrophoneIcon,
  CameraIcon,
  ExclamationTriangleIcon,
  StopCircleIcon,
  HandRaisedIcon,
  XMarkIcon,
  ArrowLeftIcon,
  InformationCircleIcon,
  XCircleIcon,
} from '@heroicons/react/24/outline';

const AIInterview = () => {
  // AI Interviewer State
  const [aiInterviewer, setAiInterviewer] = useState({
    name: 'Alex Johnson',
    title: 'AI Interviewer',
    company: 'TechCorp',
    isSpeaking: true,
    isListening: false,
    avatar: '🤖',
  });

  // User State
  const [user, setUser] = useState({
    name: 'John Smith',
    videoEnabled: true,
    audioEnabled: true,
    isSpeaking: false,
  });

  // Interview State
  const [interview, setInterview] = useState({
    id: 'interview_001',
    title: 'Frontend Developer Interview',
    company: 'TechCorp Inc.',
    duration: 30,
    timeElapsed: 0,
    status: 'live',
    isRecording: true,
    conversation: [
      {
        id: 1,
        sender: 'ai',
        text: "Hello! I'm Alex, your AI interviewer today. Welcome to TechCorp's interview process. Let's start with a brief introduction. Could you tell me about yourself and your experience with frontend development?",
        timestamp: new Date(),
      },
    ],
    currentStage: 'introduction',
  });

  // UI State
  const [showSettings, setShowSettings] = useState(false);
  const [isRecording, setIsRecording] = useState(true);
  const [userMessage, setUserMessage] = useState('');
  const [tabSwitchCount, setTabSwitchCount] = useState(0);
  const [showTabSwitchWarning, setShowTabSwitchWarning] = useState(false);
  const [showInstructions, setShowInstructions] = useState(true); // New state for instructions
  const [isEndingInterview, setIsEndingInterview] = useState(false); // New state for ending interview

  // Refs
  const timerRef = useRef(null);
  const recordingTimerRef = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const tabSwitchTimerRef = useRef(null);

  // Initialize interview and camera
  useEffect(() => {
    // Show instructions on initial load
    setShowInstructions(true);
    
    // Start camera
    startCamera();

    // Start timers
    timerRef.current = setInterval(() => {
      setInterview(prev => ({
        ...prev,
        timeElapsed: prev.timeElapsed + 1,
      }));
    }, 1000);

    // Set up tab switch detection
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Prevent copy/paste and other potentially cheating behaviors
    document.addEventListener('copy', preventCopyPaste);
    document.addEventListener('paste', preventCopyPaste);
    document.addEventListener('cut', preventCopyPaste);

    // Prevent context menu
    document.addEventListener('contextmenu', preventContextMenu);

    // Prevent keyboard shortcuts for opening new tabs/windows
    document.addEventListener('keydown', preventTabSwitchShortcuts);

    return () => {
      cleanup();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      document.removeEventListener('copy', preventCopyPaste);
      document.removeEventListener('paste', preventCopyPaste);
      document.removeEventListener('cut', preventCopyPaste);
      document.removeEventListener('contextmenu', preventContextMenu);
      document.removeEventListener('keydown', preventTabSwitchShortcuts);
    };
  }, []);

  // Cleanup function
  const cleanup = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
    if (tabSwitchTimerRef.current) clearInterval(tabSwitchTimerRef.current);
    
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
    }
  };

  // Start user's camera
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: 'user'
        },
        audio: true
      });

      streamRef.current = stream;
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }

      // Force video to be enabled
      setUser(prev => ({ ...prev, videoEnabled: true, audioEnabled: true }));
    } catch (error) {
      console.error('Error accessing camera:', error);
      alert('Camera access is required for this interview. Please enable camera permissions and refresh the page.');
    }
  };

  // Handle tab visibility change
  const handleVisibilityChange = () => {
    if (document.hidden) {
      // User switched tabs
      const newCount = tabSwitchCount + 1;
      setTabSwitchCount(newCount);
      setShowTabSwitchWarning(true);

      // Show warning for 5 seconds
      if (tabSwitchTimerRef.current) {
        clearTimeout(tabSwitchTimerRef.current);
      }

      tabSwitchTimerRef.current = setTimeout(() => {
        setShowTabSwitchWarning(false);
      }, 5000);

      // If user switches tabs too many times, end interview
      if (newCount >= 3) {
        alert('Interview terminated due to multiple tab switches. Please contact support.');
        completeInterview();
      }
    }
  };

  // Prevent copy/paste
  const preventCopyPaste = (e) => {
    e.preventDefault();
    return false;
  };

  // Prevent context menu
  const preventContextMenu = (e) => {
    e.preventDefault();
    return false;
  };

  // Prevent keyboard shortcuts for tab switching
  const preventTabSwitchShortcuts = (e) => {
    // Prevent Ctrl+T (new tab), Ctrl+W (close tab), Ctrl+Tab (switch tabs)
    if ((e.ctrlKey || e.metaKey) && 
        (e.key === 't' || e.key === 'T' || 
         e.key === 'w' || e.key === 'W' ||
         e.key === 'Tab')) {
      e.preventDefault();
      setShowTabSwitchWarning(true);
      
      setTimeout(() => {
        setShowTabSwitchWarning(false);
      }, 3000);
    }
  };

  // Disable video toggle (camera must remain on)
  const toggleUserVideo = () => {
    // Show warning that camera cannot be turned off
    setShowTabSwitchWarning(true);
    setTimeout(() => {
      setShowTabSwitchWarning(false);
    }, 3000);
  };

  const toggleUserAudio = () => {
    setUser(prev => ({ ...prev, audioEnabled: !prev.audioEnabled }));
  };

  const toggleRecording = () => {
    setIsRecording(!isRecording);
    setInterview(prev => ({ ...prev, isRecording: !prev.isRecording }));
  };

  const startAISpeaking = (message) => {
    setAiInterviewer(prev => ({ ...prev, isSpeaking: true, isListening: false }));
    
    // Add AI message to conversation
    addToConversation('ai', message);
    
    // Simulate AI speaking
    setTimeout(() => {
      setAiInterviewer(prev => ({ ...prev, isSpeaking: false, isListening: true }));
    }, 2000);
  };

  const simulateUserResponse = () => {
    if (!user.isSpeaking && aiInterviewer.isListening) {
      setUser(prev => ({ ...prev, isSpeaking: true }));
      setAiInterviewer(prev => ({ ...prev, isListening: false }));
      
      // Simulate user speaking
      setTimeout(() => {
        handleUserStopSpeaking();
      }, 3000);
    }
  };

  const handleUserStopSpeaking = () => {
    setUser(prev => ({ ...prev, isSpeaking: false }));
    
    // Add user response to conversation
    addToConversation('user', "I've shared my thoughts on that topic.");
    
    // AI asks next question after a delay
    setTimeout(() => {
      askNextQuestion();
    }, 1500);
  };

  const askNextQuestion = () => {
    const questions = [
      "Great! Now, could you explain how React's Virtual DOM works and why it's beneficial for performance?",
      "Interesting! Let's move to a coding exercise. How would you write a function to reverse a string in JavaScript?",
      "Thanks for that explanation. Tell me about a challenging project you worked on and how you overcame the obstacles.",
      "Good point. How do you handle state management in large React applications?",
      "Perfect. Finally, what are your thoughts on modern CSS frameworks like Tailwind CSS?",
      "Excellent. Thank you for your responses. That concludes our interview for today."
    ];
    
    const nextQuestion = questions[Math.floor(Math.random() * questions.length)];
    startAISpeaking(nextQuestion);
  };

  const addToConversation = (sender, text) => {
    setInterview(prev => ({
      ...prev,
      conversation: [
        ...prev.conversation,
        {
          id: Date.now(),
          sender,
          text,
          timestamp: new Date(),
        },
      ],
    }));
  };

  const completeInterview = () => {
    cleanup();
    setInterview(prev => ({ ...prev, status: 'completed' }));
    addToConversation('ai', "Thank you for completing the interview! Your responses have been recorded. We'll review them and get back to you soon.");
  };

  // New function to handle ending interview
  const handleEndInterview = () => {
    setIsEndingInterview(true);
  };

  // New function to confirm end interview
  const confirmEndInterview = () => {
    setIsEndingInterview(false);
    addToConversation('user', "[Interview ended by candidate]");
    completeInterview();
  };

  // New function to cancel end interview
  const cancelEndInterview = () => {
    setIsEndingInterview(false);
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Tab Switch Warning */}
      {showTabSwitchWarning && (
        <div className="fixed top-4 left-1/2 transform -translate-x-1/2 z-50">
          <div className="bg-red-500 text-white px-6 py-3 rounded-lg shadow-lg flex items-center gap-2 animate-pulse">
            <ExclamationTriangleIcon className="h-5 w-5" />
            <span className="font-medium">
              {tabSwitchCount > 0 
                ? `Warning: Tab switch detected (${tabSwitchCount}/3). Please stay on this tab.`
                : 'Please stay on this tab during the interview.'}
            </span>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-4 py-3">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button
                onClick={() => window.location.href = '/dashboard'}
                className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg"
              >
                <ArrowLeftIcon className="h-5 w-5" />
              </button>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                  <VideoCameraIcon className="h-5 w-5 text-white" />
                </div>
                <div>
                  <h1 className="text-sm font-semibold text-gray-900">{interview.title}</h1>
                  <p className="text-xs text-gray-500">{interview.company}</p>
                </div>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <button
                onClick={handleEndInterview}
                className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg text-sm font-medium"
              >
                <XCircleIcon className="h-4 w-4" />
                End Interview
              </button>
              
              <div className="flex items-center gap-2 bg-blue-50 px-3 py-1.5 rounded-lg">
                <ClockIcon className="h-4 w-4 text-blue-600" />
                <span className="text-sm font-medium text-gray-900">
                  {formatTime(interview.timeElapsed)}
                </span>
                <span className="text-xs text-gray-500">/ {formatTime(interview.duration * 60)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Instructions Modal */}
      {showInstructions && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-2xl">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                  <InformationCircleIcon className="h-6 w-6 text-blue-600" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-gray-900">Interview Instructions</h2>
                  <p className="text-sm text-gray-600">Please read carefully before starting</p>
                </div>
              </div>
              <button
                onClick={() => setShowInstructions(false)}
                className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg"
              >
                <XMarkIcon className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6">
              <div className="space-y-6">
                <div className="bg-blue-50 border border-blue-100 rounded-lg p-4">
                  <h3 className="font-semibold text-blue-900 mb-2">Important Rules</h3>
                  <ul className="space-y-2 text-sm text-gray-700">
                    <li className="flex items-start gap-2">
                      <div className="w-5 h-5 bg-blue-100 rounded-full flex items-center justify-center mt-0.5">
                        <span className="text-xs font-bold text-blue-600">1</span>
                      </div>
                      <span><strong>Camera must remain ON</strong> throughout the entire interview</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <div className="w-5 h-5 bg-blue-100 rounded-full flex items-center justify-center mt-0.5">
                        <span className="text-xs font-bold text-blue-600">2</span>
                      </div>
                      <span><strong>Do not switch tabs or applications</strong> - This will be detected and may result in termination</span>
                    </li>
                    {/* <li className="flex items-start gap-2">
                      <div className="w-5 h-5 bg-blue-100 rounded-full flex items-center justify-center mt-0.5">
                        <span className="text-xs font-bold text-blue-600">3</span>
                      </div>
                      <span><strong>Copy/paste is disabled</strong> - All responses must be your own</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <div className="w-5 h-5 bg-blue-100 rounded-full flex items-center justify-center mt-0.5">
                        <span className="text-xs font-bold text-blue-600">4</span>
                      </div>
                      <span><strong>Recording is in progress</strong> - Your audio and video are being recorded</span>
                    </li> */}
                  </ul>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-3">
                    <h4 className="font-semibold text-gray-900">Interview Format</h4>
                    <ul className="space-y-2 text-sm text-gray-600">
                      <li className="flex items-center gap-2">
                        <CheckCircleIcon className="h-4 w-4 text-green-500" />
                        <span>AI-powered interview questions</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircleIcon className="h-4 w-4 text-green-500" />
                        <span>Real-time conversation analysis</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircleIcon className="h-4 w-4 text-green-500" />
                        <span>Technical and behavioral questions</span>
                      </li>
                    </ul>
                  </div>
                  
                  <div className="space-y-3">
                    <h4 className="font-semibold text-gray-900">What to Expect</h4>
                    <ul className="space-y-2 text-sm text-gray-600">
                      <li className="flex items-center gap-2">
                        <ClockIcon className="h-4 w-4 text-blue-500" />
                        <span>Duration: {interview.duration} minutes</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <MicrophoneIcon className="h-4 w-4 text-blue-500" />
                        <span>Clear audio is required</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <VideoCameraIcon className="h-4 w-4 text-blue-500" />
                        <span>Good lighting recommended</span>
                      </li>
                    </ul>
                  </div>
                </div>

                <div className="bg-yellow-50 border border-yellow-100 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <ExclamationTriangleIcon className="h-5 w-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-semibold text-yellow-900 mb-1">Note</h4>
                      <p className="text-sm text-yellow-800">
                        The interview will automatically end after {interview.duration} minutes. 
                        You can also end it early using the "End Interview" button in the top right corner.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-8 flex justify-end">
                <button
                  onClick={() => setShowInstructions(false)}
                  className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg"
                >
                  Start Interview
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* End Interview Confirmation Modal */}
      {isEndingInterview && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-8 max-w-md w-full">
            <div className="text-center">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <XCircleIcon className="h-8 w-8 text-red-600" />
              </div>
              
              <h2 className="text-2xl font-bold text-gray-900 mb-3">End Interview?</h2>
              <p className="text-gray-600 mb-6">
                Are you sure you want to end this interview? 
                This action cannot be undone and your progress will be saved.
              </p>
              
              <div className="bg-gray-50 rounded-xl p-4 mb-6">
                <div className="flex justify-between mb-2">
                  <span className="text-gray-600">Time Spent:</span>
                  <span className="font-medium">{formatTime(interview.timeElapsed)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Questions Answered:</span>
                  <span className="font-medium">{Math.floor(interview.conversation.length / 2)}</span>
                </div>
              </div>
              
              <div className="flex gap-3">
                <button
                  onClick={cancelEndInterview}
                  className="flex-1 py-3 border border-gray-300 text-gray-700 hover:bg-gray-50 font-medium rounded-lg"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmEndInterview}
                  className="flex-1 py-3 bg-red-600 hover:bg-red-700 text-white font-medium rounded-lg"
                >
                  End Interview
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="max-w-7xl mx-auto p-4">
        <div className="grid grid-cols-1 gap-6">
          {/* Left Column - Video & Conversation */}
          <div className="lg:col-span-2 space-y-6">
            {/* Video Section */}
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* AI Interviewer */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                      <span className="font-medium text-gray-900">{aiInterviewer.name}</span>
                      <span className="text-sm text-gray-500">• AI Interviewer</span>
                    </div>
                    <div className="px-2 py-1 bg-purple-50 text-purple-700 rounded text-xs">
                      AI
                    </div>
                  </div>
                  
                  <div className="relative bg-gradient-to-br from-purple-50 to-pink-50 rounded-lg aspect-video flex items-center justify-center">
                    <div className="relative">
                      <div className="w-32 h-32 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center">
                        <div className="text-4xl">🤖</div>
                      </div>
                      
                      {aiInterviewer.isSpeaking && (
                        <div className="absolute -bottom-2 left-1/2 transform -translate-x-1/2">
                          <div className="flex space-x-1">
                            {[1, 2, 3].map((_, idx) => (
                              <div
                                key={idx}
                                className="w-1.5 bg-blue-500 rounded-full animate-pulse"
                                style={{ 
                                  height: '12px',
                                  animationDelay: `${idx * 0.1}s`
                                }}
                              ></div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <div className="text-center">
                    <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm ${
                      aiInterviewer.isSpeaking 
                        ? 'bg-blue-50 text-blue-700' 
                        : aiInterviewer.isListening
                        ? 'bg-green-50 text-green-700'
                        : 'bg-gray-100 text-gray-700'
                    }`}>
                      <div className={`w-2 h-2 rounded-full ${
                        aiInterviewer.isSpeaking ? 'bg-blue-500 animate-pulse' :
                        aiInterviewer.isListening ? 'bg-green-500 animate-pulse' :
                        'bg-gray-400'
                      }`}></div>
                      <span>
                        {aiInterviewer.isSpeaking ? 'Speaking...' : 
                         aiInterviewer.isListening ? 'Listening...' : 'Ready'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* User Video */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                      <span className="font-medium text-gray-900">You</span>
                      <span className="text-sm text-gray-500">• Candidate</span>
                      {tabSwitchCount > 0 && (
                        <span className="text-xs text-red-600">
                          Tab switches: {tabSwitchCount}/3
                        </span>
                      )}
                    </div>
                    <div className="flex gap-1">
                      <button
                        onClick={toggleUserAudio}
                        className={`p-1.5 rounded ${
                          user.audioEnabled 
                            ? 'text-green-600 hover:bg-green-50' 
                            : 'text-red-600 hover:bg-red-50'
                        }`}
                      >
                        <MicrophoneIcon className="h-4 w-4" />
                      </button>
                      <button
                        onClick={toggleUserVideo}
                        className="p-1.5 rounded text-gray-400 cursor-not-allowed"
                        title="Camera must remain on during interview"
                        disabled
                      >
                        <CameraIcon className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  
                  <div className="relative bg-gradient-to-br from-blue-50 to-cyan-50 rounded-lg aspect-video flex items-center justify-center overflow-hidden">
                    {/* Real Camera Feed */}
                    <video
                      ref={videoRef}
                      autoPlay
                      muted={!user.audioEnabled}
                      className="w-full h-full object-cover"
                      style={{
                        transform: 'scaleX(-1)' // Mirror the video
                      }}
                    />
                    
                    {user.isSpeaking && (
                      <div className="absolute -bottom-2 left-1/2 transform -translate-x-1/2 z-10">
                        <div className="flex space-x-1">
                          {[1, 2, 3].map((_, idx) => (
                            <div
                              key={idx}
                              className="w-1.5 bg-green-500 rounded-full animate-pulse"
                              style={{ 
                                height: '12px',
                                animationDelay: `${idx * 0.1}s`
                              }}
                            ></div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Camera Status Overlay */}
                    <div className="absolute top-2 left-2 bg-black bg-opacity-50 text-white px-2 py-1 rounded text-xs">
                      LIVE
                    </div>
                  </div>
                  
                  <div className="text-center">
                    <button
                      onClick={simulateUserResponse}
                      className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg"
                    >
                      <HandRaisedIcon className="h-4 w-4" />
                      Answer Question
                    </button>
                  </div>
                </div>
              </div>
            </div>
              
              <div className="bg-blue-50 border border-blue-100 rounded-lg p-4">
                <p className="text-gray-800">{interview.conversation[interview.conversation.length - 1].text}</p>
              </div>
            {/* </div> */}
          </div>

        </div>
      </div>

      {/* Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl w-full max-w-md">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">Interview Settings</h3>
              <button
                onClick={() => setShowSettings(false)}
                className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg"
              >
                <XMarkIcon className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              <div>
                <h4 className="font-medium text-gray-900 mb-3">Media Settings</h4>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CameraIcon className="h-5 w-5 text-gray-600" />
                      <span className="text-gray-700">Camera</span>
                    </div>
                    <div className="px-2 py-1 bg-gray-100 text-gray-600 rounded text-xs">
                      Required
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <MicrophoneIcon className="h-5 w-5 text-gray-600" />
                      <span className="text-gray-700">Microphone</span>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={user.audioEnabled}
                        onChange={toggleUserAudio}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-500"></div>
                    </label>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <StopCircleIcon className="h-5 w-5 text-gray-600" />
                      <span className="text-gray-700">Recording</span>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isRecording}
                        onChange={toggleRecording}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-500"></div>
                    </label>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="font-medium text-gray-900 mb-3">Security Settings</h4>
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-sm">
                    <div className={`w-2 h-2 rounded-full ${tabSwitchCount === 0 ? 'bg-green-500' : tabSwitchCount < 3 ? 'bg-yellow-500' : 'bg-red-500'}`}></div>
                    <span className="text-gray-700">Tab Switch Detection: {tabSwitchCount}/3</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    <span className="text-gray-700">Camera Monitoring Active</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    <span className="text-gray-700">Anti-Cheat Protection</span>
                  </div>
                </div>
              </div>

              <button
                onClick={() => setShowSettings(false)}
                className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg"
              >
                Close Settings
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Interview Complete Modal */}
      {interview.status === 'completed' && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-8 max-w-md w-full">
            <div className="text-center">
              <div className="w-16 h-16 bg-gradient-to-r from-green-400 to-blue-500 rounded-full flex items-center justify-center mx-auto mb-6">
                <CheckCircleIcon className="h-8 w-8 text-white" />
              </div>
              
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Interview Complete!</h2>
              <p className="text-gray-600 mb-6">
                Your AI interview has been successfully recorded and analyzed.
              </p>
              
              <div className="bg-gray-50 rounded-xl p-6 mb-6">
                <h3 className="font-semibold text-gray-900 mb-4">Summary</h3>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Duration</span>
                    <span className="font-medium">{formatTime(interview.timeElapsed)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Conversation</span>
                    <span className="font-medium">{interview.conversation.length} messages</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Tab Switches</span>
                    <span className={`font-medium ${tabSwitchCount === 0 ? 'text-green-600' : tabSwitchCount < 3 ? 'text-yellow-600' : 'text-red-600'}`}>
                      {tabSwitchCount}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Status</span>
                    <span className="font-medium text-green-600">Ready for Review</span>
                  </div>
                </div>
              </div>
              
              <div className="flex flex-col gap-3">
                <button
                  onClick={() => window.location.href = '/dashboard'}
                  className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg"
                >
                  Return to Dashboard
                </button>
                <button
                  onClick={() => window.location.href = '/feedback'}
                  className="w-full py-3 border border-blue-600 text-blue-600 hover:bg-blue-50 font-medium rounded-lg"
                >
                  View Detailed Feedback
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AIInterview;