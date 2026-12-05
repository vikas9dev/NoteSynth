'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { UdemyCourse } from './types/udemy';
import CookieInput from './components/CookieInput';
import CourseGrid from './components/CourseGrid';
import { ArrowRightIcon } from '@heroicons/react/24/outline';

export default function Home() {
  const router = useRouter();
  // null: nothing loaded yet (or the session expired); []: loaded, but the account has no courses.
  const [courses, setCourses] = useState<UdemyCourse[] | null>(null);
  const [selectedCourse, setSelectedCourse] = useState<UdemyCourse | null>(null);

  const handleCoursesLoaded = (loaded: UdemyCourse[] | null) => {
    setCourses(loaded);
    // Drop a selection that is no longer in the list.
    setSelectedCourse(prev => (prev && loaded?.some(c => c.id === prev.id) ? prev : null));
  };

  const handleGenerateNotes = () => {
    if (!selectedCourse) return;
    router.push(`/course/${selectedCourse.id}`);
  };

  return (
    // The layout already provides <main>.
    <div className="min-h-screen pb-24">
      <CookieInput onCoursesLoaded={handleCoursesLoaded} />

      {courses && courses.length > 0 && (
        <div className="space-y-8">
          <CourseGrid
            courses={courses}
            selectedCourseId={selectedCourse?.id || null}
            onCourseSelect={setSelectedCourse}
          />

          {/* Floating Action Button */}
          {selectedCourse && (
            <div className="fixed bottom-8 left-1/2 transform -translate-x-1/2 z-40 scale-in w-[calc(100%-2rem)] sm:w-auto">
              <button
                type="button"
                onClick={handleGenerateNotes}
                className="btn-gradient w-full sm:w-auto flex items-center justify-center gap-3 px-8 py-4 text-lg shadow-2xl"
              >
                <span className="font-bold truncate">
                  Select Lectures from {selectedCourse.title.length > 30 ? `${selectedCourse.title.substring(0, 30)}...` : selectedCourse.title}
                </span>
                <ArrowRightIcon className="h-6 w-6 flex-shrink-0" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Loaded, but the account has no courses */}
      {courses && courses.length === 0 && (
        <div className="text-center py-16 scale-in">
          <div className="text-6xl mb-4" aria-hidden="true">📭</div>
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
            No courses on this account
          </h3>
          <p className="text-gray-600 dark:text-gray-400">
            This Udemy account isn&apos;t enrolled in any courses yet. Enroll in a course on Udemy, then load your courses again.
          </p>
        </div>
      )}

      {/* Nothing loaded yet */}
      {courses === null && (
        <div className="text-center py-16 scale-in">
          <div className="text-6xl mb-4" aria-hidden="true">🎓</div>
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
            Ready to get started?
          </h3>
          <p className="text-gray-600 dark:text-gray-400">
            Enter your Udemy cookie above to see your courses
          </p>
        </div>
      )}
    </div>
  );
}
