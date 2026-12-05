import type { Metadata } from 'next';

export interface BlogPost {
    slug: string;
    title: string;
    /** Shorter title for the browser tab and link previews. */
    seoTitle?: string;
    description: string;
    readTime: string;
    date: string;
    featured: boolean;
}

/** Blog posts, newest first. Used by the blog index, each post's metadata and the sitemap. */
export const blogs: BlogPost[] = [
    {
        slug: 'youtube-videos-and-playlists',
        title: 'Notes from YouTube Videos and Playlists',
        description: 'Paste a YouTube link to get its captions as Markdown, or a playlist link to pick videos and download them all as one ZIP. Works in captions or AI notes mode, with no YouTube account or API key.',
        readTime: '5 min',
        date: 'December 2026',
        featured: true,
    },
    {
        slug: 'claude-integration',
        title: 'AI Notes with Claude: Claude Code CLI or API Key',
        description: 'Claude is now the default AI for notes. Already use Claude Code? NoteSynth detects it automatically, no key needed. Otherwise paste a Claude API key in Settings. Here is how both work and which to pick.',
        readTime: '6 min',
        date: 'December 2026',
        featured: false,
    },
    {
        slug: 'automatic-cookie-detection',
        title: 'No More Copy-Pasting: Automatic Cookie Detection',
        description: 'Running NoteSynth on your own computer? It can now find your Udemy login in Chrome, Brave, Edge or Firefox and fill in the cookie for you. Here is how it works and how it keeps your data safe.',
        readTime: '5 min',
        date: 'December 2026',
        featured: false,
    },
    {
        slug: 'history-and-progress',
        title: 'Real-Time Progress & Generation History',
        description: 'Watch your notes being generated in real-time with our new progress table. Plus, track all your past sessions in the dedicated History page.',
        readTime: '3 min',
        date: 'February 2026',
        featured: false,
    },
    {
        slug: 'new-features-customization',
        title: 'Introducing Complete Customization: NoteSynth 2.0',
        description: 'Take full control of your notes with custom AI prompts and flexible output formats. Learn how to tailor NoteSynth to your learning style.',
        readTime: '4 min',
        date: 'February 2026',
        featured: false,
    },
    {
        slug: 'what-is-notesynth',
        title: 'Transform Your Udemy Course Videos into Beautiful Study Notes with NoteSynth',
        seoTitle: 'What Is NoteSynth?',
        description: 'Discover how NoteSynth downloads your Udemy course captions as Markdown, and can optionally turn them into well-structured study notes with AI.',
        readTime: '5 min',
        date: 'February 2026',
        featured: false,
    },
    {
        slug: 'how-notesynth-works',
        title: 'How NoteSynth Works: A Behind-the-Scenes Look',
        description: 'Ever wondered how NoteSynth transforms video lectures into perfectly formatted study notes? Learn about the 6-step process and technical architecture.',
        readTime: '7 min',
        date: 'February 2026',
        featured: false,
    },
];

/** Page metadata for a blog post, from its entry in `blogs`. */
export function postMetadata(slug: string): Metadata {
    const post = blogs.find((b) => b.slug === slug);
    if (!post) throw new Error(`Unknown blog post: ${slug}`);
    const title = post.seoTitle ?? post.title;
    return {
        title,
        description: post.description,
        alternates: { canonical: `/blog/${slug}` },
        openGraph: {
            title,
            description: post.description,
            type: 'article',
            url: `/blog/${slug}`,
        },
    };
}
