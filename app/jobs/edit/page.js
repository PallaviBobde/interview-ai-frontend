'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  BriefcaseIcon,
  CurrencyDollarIcon,
  MapPinIcon,
  ClockIcon,
  BuildingOfficeIcon,
  DocumentTextIcon,
  TagIcon,
  PlusIcon,
  XMarkIcon,
  ArrowLeftIcon,
  TrashIcon,
  EyeIcon,
} from '@heroicons/react/24/outline';

export default function EditJobPosting({ params }) {
  const router = useRouter();
  const [jobData, setJobData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [newSkill, setNewSkill] = useState('');
  
  // Mock job data - in real app, fetch from API based on params.id
  const mockJobData = {
    id: params.id,
    title: 'Senior Frontend Developer',
    company: 'Tech Innovations Inc.',
    location: 'San Francisco, CA (Hybrid)',
    jobType: 'Full-time',
    salaryRange: {
      min: '120000',
      max: '150000',
      currency: 'USD',
    },
    experienceLevel: 'Senior',
    description: 'We are looking for a Senior Frontend Developer to join our team and help build the next generation of our web applications. You will be responsible for leading frontend development initiatives, mentoring junior developers, and collaborating with cross-functional teams.',
    requirements: [
      '5+ years of experience with React',
      'Strong knowledge of TypeScript',
      'Experience with modern frontend build tools',
      'Familiarity with testing frameworks',
      'Excellent communication skills'
    ],
    benefits: [
      'Health, dental, and vision insurance',
      '401(k) matching',
      'Flexible work hours',
      'Remote work options',
      'Professional development budget'
    ],
    skills: ['React', 'TypeScript', 'Next.js', 'Tailwind CSS', 'GraphQL', 'Jest'],
    category: 'Engineering',
    remotePolicy: 'Hybrid',
    applicationDeadline: '2024-03-31',
    status: 'active',
    applicants: 42,
    views: 156,
    postedDate: '2024-01-15',
  };

  useEffect(() => {
    // Simulate API fetch
    setTimeout(() => {
      setJobData(mockJobData);
      setIsLoading(false);
    }, 500);
  }, []);

  const jobTypes = ['Full-time', 'Part-time', 'Contract', 'Internship', 'Remote'];
  const experienceLevels = ['Entry-level', 'Mid-level', 'Senior', 'Lead', 'Executive'];
  const categories = ['Engineering', 'Design', 'Product', 'Marketing', 'Sales', 'Operations', 'HR', 'Finance'];
  const remotePolicies = ['On-site', 'Hybrid', 'Remote', 'Flexible'];

  const handleInputChange = (field, value) => {
    setJobData({
      ...jobData,
      [field]: value,
    });
  };

  const handleNestedChange = (parent, field, value) => {
    setJobData({
      ...jobData,
      [parent]: {
        ...jobData[parent],
        [field]: value,
      },
    });
  };

  const handleListAdd = (listName) => {
    setJobData({
      ...jobData,
      [listName]: [...jobData[listName], ''],
    });
  };

  const handleListChange = (listName, index, value) => {
    const updatedList = [...jobData[listName]];
    updatedList[index] = value;
    setJobData({
      ...jobData,
      [listName]: updatedList,
    });
  };

  const handleListRemove = (listName, index) => {
    const updatedList = jobData[listName].filter((_, i) => i !== index);
    setJobData({
      ...jobData,
      [listName]: updatedList,
    });
  };

  const handleSkillAdd = () => {
    if (newSkill.trim() && !jobData.skills.includes(newSkill.trim())) {
      setJobData({
        ...jobData,
        skills: [...jobData.skills, newSkill.trim()],
      });
      setNewSkill('');
    }
  };

  const handleSkillRemove = (skillToRemove) => {
    setJobData({
      ...jobData,
      skills: jobData.skills.filter(skill => skill !== skillToRemove),
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    // Simulate API call
    setTimeout(() => {
      console.log('Job updated:', jobData);
      alert('Job updated successfully!');
      setIsSubmitting(false);
      router.push('/recruiter/jobs');
    }, 1000);
  };

  const handleDelete = () => {
    if (confirm('Are you sure you want to delete this job posting? This action cannot be undone.')) {
      // Delete API call
      setTimeout(() => {
        alert('Job deleted successfully!');
        router.push('/recruiter/jobs');
      }, 1000);
    }
  };

  const handlePreview = () => {
    router.push(`/jobs/${jobData.id}`);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading job details...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Header with Stats */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center">
                <button
                  onClick={() => router.back()}
                  className="mr-3 p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg"
                >
                  <ArrowLeftIcon className="h-5 w-5" />
                </button>
                <h1 className="text-2xl font-bold text-gray-900">Edit Job Posting</h1>
              </div>
              <p className="text-gray-600 mt-1 ml-11">Update your job posting details</p>
            </div>
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <span className="px-2 py-1 bg-green-100 text-green-800 rounded">Active</span>
              <span>•</span>
              <span>{jobData.applicants} applicants</span>
              <span>•</span>
              <span>{jobData.views} views</span>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          {/* Basic Information Card */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-6">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900 flex items-center">
                <BriefcaseIcon className="h-5 w-5 mr-2 text-blue-600" />
                Basic Information
              </h2>
            </div>
            <div className="p-6">
              <div className="space-y-6">
                {/* Job Title */}
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    Job Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={jobData.title}
                    onChange={(e) => handleInputChange('title', e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>

                {/* Company & Location */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-900 mb-2 flex items-center">
                      <BuildingOfficeIcon className="h-4 w-4 mr-2 text-gray-400" />
                      Company
                    </label>
                    <input
                      type="text"
                      value={jobData.company}
                      onChange={(e) => handleInputChange('company', e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-900 mb-2 flex items-center">
                      <MapPinIcon className="h-4 w-4 mr-2 text-gray-400" />
                      Location *
                    </label>
                    <input
                      type="text"
                      required
                      value={jobData.location}
                      onChange={(e) => handleInputChange('location', e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>

                {/* Job Type & Experience */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-900 mb-2 flex items-center">
                      <ClockIcon className="h-4 w-4 mr-2 text-gray-400" />
                      Job Type
                    </label>
                    <select
                      value={jobData.jobType}
                      onChange={(e) => handleInputChange('jobType', e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      {jobTypes.map(type => (
                        <option key={type} value={type}>{type}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-900 mb-2">
                      Experience Level
                    </label>
                    <select
                      value={jobData.experienceLevel}
                      onChange={(e) => handleInputChange('experienceLevel', e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      {experienceLevels.map(level => (
                        <option key={level} value={level}>{level}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Remote Policy & Category */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-900 mb-2">
                      Remote Policy
                    </label>
                    <select
                      value={jobData.remotePolicy}
                      onChange={(e) => handleInputChange('remotePolicy', e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      {remotePolicies.map(policy => (
                        <option key={policy} value={policy}>{policy}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-900 mb-2 flex items-center">
                      <TagIcon className="h-4 w-4 mr-2 text-gray-400" />
                      Category
                    </label>
                    <select
                      value={jobData.category}
                      onChange={(e) => handleInputChange('category', e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      {categories.map(category => (
                        <option key={category} value={category}>{category}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Salary Range */}
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2 flex items-center">
                    <CurrencyDollarIcon className="h-4 w-4 mr-2 text-gray-400" />
                    Salary Range
                  </label>
                  <div className="flex items-center space-x-4">
                    <div className="flex-1">
                      <input
                        type="number"
                        value={jobData.salaryRange.min}
                        onChange={(e) => handleNestedChange('salaryRange', 'min', e.target.value)}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        placeholder="Min"
                      />
                    </div>
                    <span className="text-gray-500">to</span>
                    <div className="flex-1">
                      <input
                        type="number"
                        value={jobData.salaryRange.max}
                        onChange={(e) => handleNestedChange('salaryRange', 'max', e.target.value)}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        placeholder="Max"
                      />
                    </div>
                    <div>
                      <select
                        value={jobData.salaryRange.currency}
                        onChange={(e) => handleNestedChange('salaryRange', 'currency', e.target.value)}
                        className="px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      >
                        <option value="USD">USD</option>
                        <option value="EUR">EUR</option>
                        <option value="GBP">GBP</option>
                        <option value="CAD">CAD</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Job Description Card */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-6">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900 flex items-center">
                <DocumentTextIcon className="h-5 w-5 mr-2 text-blue-600" />
                Job Description & Requirements
              </h2>
            </div>
            <div className="p-6">
              <div className="space-y-6">
                {/* Job Description */}
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    Job Description *
                  </label>
                  <textarea
                    required
                    value={jobData.description}
                    onChange={(e) => handleInputChange('description', e.target.value)}
                    rows="6"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>

                {/* Requirements */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-sm font-medium text-gray-900">
                      Requirements *
                    </label>
                    <button
                      type="button"
                      onClick={() => handleListAdd('requirements')}
                      className="text-sm text-blue-600 hover:text-blue-700 flex items-center"
                    >
                      <PlusIcon className="h-4 w-4 mr-1" />
                      Add Requirement
                    </button>
                  </div>
                  <div className="space-y-3">
                    {jobData.requirements.map((requirement, index) => (
                      <div key={index} className="flex items-center">
                        <div className="flex-1">
                          <input
                            type="text"
                            required={index === 0}
                            value={requirement}
                            onChange={(e) => handleListChange('requirements', index, e.target.value)}
                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            placeholder={`Requirement ${index + 1}`}
                          />
                        </div>
                        {jobData.requirements.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleListRemove('requirements', index)}
                            className="ml-3 p-2 text-gray-400 hover:text-red-500"
                          >
                            <XMarkIcon className="h-5 w-5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Skills */}
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    Required Skills
                  </label>
                  <div className="flex items-center mb-3">
                    <input
                      type="text"
                      value={newSkill}
                      onChange={(e) => setNewSkill(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleSkillAdd();
                        }
                      }}
                      className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Add a skill and press Enter"
                    />
                    <button
                      type="button"
                      onClick={handleSkillAdd}
                      className="ml-3 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                    >
                      <PlusIcon className="h-5 w-5" />
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {jobData.skills.map((skill, index) => (
                      <div key={index} className="flex items-center bg-blue-50 text-blue-700 px-3 py-2 rounded-lg">
                        <span>{skill}</span>
                        <button
                          type="button"
                          onClick={() => handleSkillRemove(skill)}
                          className="ml-2 text-blue-500 hover:text-blue-700"
                        >
                          <XMarkIcon className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Benefits & Additional Info Card */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-8">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900">Benefits & Additional Information</h2>
            </div>
            <div className="p-6">
              <div className="space-y-6">
                {/* Benefits */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-sm font-medium text-gray-900">
                      Benefits
                    </label>
                    <button
                      type="button"
                      onClick={() => handleListAdd('benefits')}
                      className="text-sm text-blue-600 hover:text-blue-700 flex items-center"
                    >
                      <PlusIcon className="h-4 w-4 mr-1" />
                      Add Benefit
                    </button>
                  </div>
                  <div className="space-y-3">
                    {jobData.benefits.map((benefit, index) => (
                      <div key={index} className="flex items-center">
                        <div className="flex-1">
                          <input
                            type="text"
                            value={benefit}
                            onChange={(e) => handleListChange('benefits', index, e.target.value)}
                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            placeholder={`Benefit ${index + 1}`}
                          />
                        </div>
                        {jobData.benefits.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleListRemove('benefits', index)}
                            className="ml-3 p-2 text-gray-400 hover:text-red-500"
                          >
                            <XMarkIcon className="h-5 w-5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Application Deadline */}
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    Application Deadline
                  </label>
                  <input
                    type="date"
                    value={jobData.applicationDeadline}
                    onChange={(e) => handleInputChange('applicationDeadline', e.target.value)}
                    className="px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex justify-between items-center mb-8">
            <div className="flex space-x-4">
              <button
                type="button"
                onClick={handlePreview}
                className="flex items-center px-4 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                <EyeIcon className="h-5 w-5 mr-2" />
                Preview
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="flex items-center px-4 py-3 border border-red-300 text-red-700 rounded-lg hover:bg-red-50"
              >
                <TrashIcon className="h-5 w-5 mr-2" />
                Delete
              </button>
            </div>
            <div className="flex space-x-4">
              <button
                type="button"
                onClick={() => router.back()}
                className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className={`px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 ${
                  isSubmitting ? 'opacity-75 cursor-not-allowed' : ''
                }`}
              >
                {isSubmitting ? (
                  <span className="flex items-center">
                    <svg className="animate-spin h-5 w-5 mr-2 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Updating...
                  </span>
                ) : (
                  'Update Job'
                )}
              </button>
            </div>
          </div>

          {/* Status Information */}
          <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-sm text-blue-800">
              ℹ️ <strong>Note:</strong> This job posting was originally created on {new Date(jobData.postedDate).toLocaleDateString()}. 
              Any changes will be visible to candidates immediately.
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}