"use client";

import { Fragment, useState } from "react";
import { Dialog, Transition } from "@headlessui/react";
import {
  XMarkIcon,
  LinkIcon,
  CheckIcon,
  DocumentDuplicateIcon,
  BuildingOffice2Icon,
  ShareIcon,
} from "@heroicons/react/24/outline";
import {
  BriefcaseIcon,
} from "@heroicons/react/24/outline";

interface ShareMiniModalProps {
  interviewId: string;
  jobTitle?: string;
  onClose: () => void;
}

export default function ShareMiniModal({ 
  interviewId, 
  jobTitle, 
  onClose 
}: ShareMiniModalProps) {
  const [copied, setCopied] = useState(false);
  
  const shareUrl = typeof window !== "undefined" 
    ? `${window.location.origin}/interview/${interviewId}`
    : "";

  const copyLink = async () => {
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const shareNative = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: jobTitle || 'Job Opportunity',
          text: `Check out this job opportunity: ${jobTitle}`,
          url: shareUrl,
        });
        onClose();
      } catch (err) {
        console.error('Error sharing:', err);
      }
    } else {
      copyLink();
    }
  };

  return (
    <Transition appear show={true} as={Fragment}>
      <Dialog as="div" className="relative z-50" onClose={onClose}>
        <Transition.Child
          as={Fragment}
          enter="ease-out duration-200"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-150"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-black/10 backdrop-blur-[2px]" />
        </Transition.Child>

        <div className="fixed inset-0 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4">
            <Transition.Child
              as={Fragment}
              enter="ease-out duration-200"
              enterFrom="opacity-0 scale-95"
              enterTo="opacity-100 scale-100"
              leave="ease-in duration-150"
              leaveFrom="opacity-100 scale-100"
              leaveTo="opacity-0 scale-95"
            >
              <Dialog.Panel className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
                <div className="p-5">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      {/* <div className="p-1.5 rounded-lg bg-[#39b7fb]/10">
                        <ShareIcon className="w-4 h-4 text-[#39b7fb]" />
                      </div> */}
                      <Dialog.Title className=" font-semibold text-gray-900">
                        Share via
                      </Dialog.Title>
                    </div>
                    <button
                      onClick={onClose}
                      className="p-1 rounded-lg text-gray-400 hover:text-gray-500 hover:bg-gray-100 transition-colors"
                    >
                      <XMarkIcon className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="space-y-3">
                    {/* Native Share (iOS/Android) */}
                    {navigator.share && (
                      <button
                        onClick={shareNative}
                        className="w-full flex items-center justify-between p-3 bg-gray-50 hover:bg-gray-100 rounded-xl transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <div className="p-2 rounded-lg bg-[#39b7fb]/10">
                            <ShareIcon className="w-5 h-5 text-[#39b7fb]" />
                          </div>
                          <div className="text-left">
                            <p className=" font-medium text-gray-900">Share via...</p>
                            <p className="text-sm text-gray-500">Messages, Email, AirDrop, etc.</p>
                          </div>
                        </div>
                        {/* <span className="text-xs text-gray-400">Native</span> */}
                      </button>
                    )}

                    {/* Copy Link */}
                    <button
                      onClick={copyLink}
                      className="w-full flex items-center justify-between p-3 bg-gray-50 hover:bg-gray-100 rounded-xl transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-lg ${copied ? 'bg-emerald-50' : 'bg-gray-200/50'}`}>
                          {copied ? (
                            <CheckIcon className="w-5 h-5 text-emerald-600" />
                          ) : (
                            <LinkIcon className="w-5 h-5 text-gray-600" />
                          )}
                        </div>
                        <div className="text-left">
                          <p className=" font-medium text-gray-900">
                            {copied ? 'Copied!' : 'Copy link'}
                          </p>
                          <p className=" text-gray-500 truncate max-w-[150px]">
                            {shareUrl.replace(/^https?:\/\//, '')}
                          </p>
                        </div>
                      </div>
                      <DocumentDuplicateIcon className="w-4 h-4 text-gray-400" />
                    </button>

                    {/* Job Preview */}
                    {jobTitle && (
                      <div className="mt-2 pt-2 border-t border-gray-100">
                        <div className="flex items-center gap-2 p-2">
                          <BriefcaseIcon className="w-4 h-4 text-gray-400" />
                          <p className=" text-gray-600 line-clamp-1">
                            {jobTitle}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </div>
      </Dialog>
    </Transition>
  );
}