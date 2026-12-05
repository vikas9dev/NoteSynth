import type { MetadataRoute } from 'next';
import { blogs } from './blog/posts';
import { SITE_URL } from './siteUrl';

const PAGES = ['', '/youtube', '/about', '/blog'];

export default function sitemap(): MetadataRoute.Sitemap {
    return [
        ...PAGES.map((path) => ({
            url: `${SITE_URL}${path}`,
            changeFrequency: 'monthly' as const,
            priority: path === '' ? 1 : 0.8,
        })),
        ...blogs.map((post) => ({
            url: `${SITE_URL}/blog/${post.slug}`,
            changeFrequency: 'yearly' as const,
            priority: 0.6,
        })),
    ];
}
