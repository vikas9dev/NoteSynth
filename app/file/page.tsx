import type { Metadata } from 'next';
import Link from 'next/link';
import { CloudArrowUpIcon, ClockIcon } from '@heroicons/react/24/outline';

export const metadata: Metadata = {
    title: 'File Upload (Coming Soon) | NoteSynth',
    description: 'Generate notes from your own audio and video files. Coming soon to NoteSynth.',
};

const planned = [
    { title: 'Audio & video files', text: 'Upload MP4, MP3, WAV, M4A and other common formats.' },
    { title: 'Same two modes', text: 'Get a plain transcript, or AI notes with Claude, Groq or Gemini.' },
    { title: 'Batch uploads', text: 'Process several files at once and download one ZIP.' },
];

export default function FileUploadPage() {
    return (
        <div className="py-12">
            <div className="mb-8 text-center">
                <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 text-sm font-medium mb-4">
                    <ClockIcon className="h-4 w-4" aria-hidden="true" />
                    Coming soon
                </span>
                <div className="flex items-center justify-center gap-2 mb-4">
                    <CloudArrowUpIcon className="h-9 w-9 text-indigo-500" aria-hidden="true" />
                    <h1 className="text-3xl md:text-4xl font-extrabold gradient-text">File Upload</h1>
                </div>
                <p className="text-gray-600 dark:text-gray-400 text-lg max-w-[42rem] mx-auto">
                    Generate notes from your own audio and video recordings. This feature isn&apos;t available yet.
                </p>
            </div>

            <div className="glass-card rounded-2xl p-6 md:p-8 max-w-3xl mx-auto">
                <div
                    className="border-2 border-dashed border-gray-300 dark:border-slate-600 rounded-xl p-10 text-center opacity-60"
                    aria-disabled="true"
                >
                    <CloudArrowUpIcon className="h-12 w-12 text-gray-400 dark:text-gray-500 mx-auto mb-3" aria-hidden="true" />
                    <p className="text-gray-600 dark:text-gray-300 font-medium">File uploads are not available yet</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Planned support: MP4, MP3, WAV, M4A and more</p>
                </div>

                <h2 className="text-lg font-bold text-gray-900 dark:text-white mt-8 mb-4">What&apos;s planned</h2>
                <ul className="grid sm:grid-cols-3 gap-4">
                    {planned.map((item) => (
                        <li key={item.title} className="p-4 rounded-xl bg-gray-50 dark:bg-slate-700/50">
                            <h3 className="font-semibold text-gray-900 dark:text-white text-sm">{item.title}</h3>
                            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{item.text}</p>
                        </li>
                    ))}
                </ul>

                <p className="text-sm text-gray-600 dark:text-gray-400 mt-8 text-center">
                    In the meantime, get notes from{' '}
                    <Link href="/" className="text-indigo-600 dark:text-indigo-400 hover:underline">Udemy courses</Link> or{' '}
                    <Link href="/youtube" className="text-indigo-600 dark:text-indigo-400 hover:underline">YouTube videos</Link>.
                </p>
            </div>
        </div>
    );
}
