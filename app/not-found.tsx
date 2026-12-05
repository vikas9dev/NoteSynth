import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
    title: 'Page not found',
};

const links = [
    { href: '/', label: 'Udemy captions' },
    { href: '/youtube', label: 'YouTube captions' },
    { href: '/blog', label: 'Blog' },
];

export default function NotFound() {
    return (
        <div className="min-h-[60vh] flex items-center justify-center py-16 px-4">
            <div className="glass-card rounded-2xl p-8 md:p-12 max-w-lg w-full text-center">
                <p className="text-6xl font-extrabold gradient-text mb-4">404</p>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-3">Page not found</h1>
                <p className="text-gray-600 dark:text-gray-400 mb-8">
                    This page doesn&apos;t exist or has moved. Try one of these instead:
                </p>
                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                    {links.map((link) => (
                        <Link
                            key={link.href}
                            href={link.href}
                            className="px-4 py-2 rounded-lg bg-gradient-to-r from-indigo-500 to-purple-500 text-white font-medium hover:opacity-90 transition-opacity focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2"
                        >
                            {link.label}
                        </Link>
                    ))}
                </div>
            </div>
        </div>
    );
}
