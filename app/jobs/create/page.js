'use client';

import { useState } from 'react';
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
  QuestionMarkCircleIcon,
} from '@heroicons/react/24/outline';

export default function CreateJobPosting() {
  const [jobData, setJobData] = useState({
    title: '',
    company: 'Tech Innovations Inc.', // Could be from recruiter profile
    location: '',
    jobType: 'Full-time',
    salaryRange: {
      min: '',
      max: '',
      currency: 'USD',
    },
    experienceLevel: 'Mid-level',
    description: '',
    requirements: [''],
    benefits: [''],
    skills: [],
    category: 'Engineering',
    remotePolicy: 'Hybrid',
    applicationDeadline: '',
  });

  const [newSkill, setNewSkill] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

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
      console.log('Job posting submitted:', jobData);
      alert('Job posted successfully!');
      setIsSubmitting(false);
      // Reset form or redirect
      // setJobData({...}) // Reset if needed
    }, 1000);
  };

  const handleReset = () => {
    if (confirm('Are you sure you want to reset? All unsaved changes will be lost.')) {
      setJobData({
        title: '',
        company: 'Tech Innovations Inc.',
        location: '',
        jobType: 'Full-time',
        salaryRange: {
          min: '',
          max: '',
          currency: 'USD',
        },
        experienceLevel: 'Mid-level',
        description: '',
        requirements: [''],
        benefits: [''],
        skills: [],
        category: 'Engineering',
        remotePolicy: 'Hybrid',
        applicationDeadline: '',
      });
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Create Job Posting</h1>
          <p className="text-gray-600 mt-1">Fill in the details below to post a new job opportunity</p>
        </div>

        {/* Progress Indicator */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                <div className="h-full bg-blue-600 rounded-full" style={{ width: '33%' }}></div>
              </div>
              <p className="text-sm text-gray-600 mt-2">Step 1 of 3: Basic Information</p>
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="ml-4 text-sm text-gray-500 hover:text-gray-700"
            >
              Reset Form
            </button>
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
                    placeholder="e.g., Senior Frontend Developer"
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
                      placeholder="e.g., San Francisco, CA or Remote"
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
                    Salary Range (Optional)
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
                    placeholder="Describe the role, responsibilities, and impact..."
                  />
                  <p className="text-sm text-gray-500 mt-2">What will the candidate do in this role?</p>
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
                      Benefits (Optional)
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
                    Application Deadline (Optional)
                  </label>
                  <input
                    type="date"
                    value={jobData.applicationDeadline}
                    onChange={(e) => handleInputChange('applicationDeadline', e.target.value)}
                    className="px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                  <p className="text-sm text-gray-500 mt-2">Leave empty for no specific deadline</p>
                </div>
              </div>
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex justify-between items-center mb-8">
            <div className="text-sm text-gray-600 flex items-center">
              <QuestionMarkCircleIcon className="h-5 w-5 mr-2" />
              Fields marked with * are required
            </div>
            <div className="flex space-x-4">
              <button
                type="button"
                onClick={handleReset}
                className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                Reset
              </button>
              <button
                type="button"
                className="px-6 py-3 bg-gray-800 text-white rounded-lg hover:bg-gray-900"
              >
                Save Draft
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
                    Posting...
                  </span>
                ) : (
                  'Post Job'
                )}
              </button>
            </div>
          </div>

          {/* Preview Note */}
          <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-sm text-blue-800">
              💡 <strong>Tip:</strong> Your job posting will be reviewed within 24 hours. 
              Make sure all information is accurate before submitting.
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}