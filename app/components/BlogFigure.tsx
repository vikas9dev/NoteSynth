import Image from 'next/image';

interface BlogFigureProps {
    src: string;
    alt: string;
    width: number;
    height: number;
    caption?: string;
}

/** Screenshot with a caption, sized responsively for blog posts. */
export default function BlogFigure({ src, alt, width, height, caption }: BlogFigureProps) {
    return (
        <figure className="my-6">
            <Image
                src={src}
                alt={alt}
                width={width}
                height={height}
                sizes="(max-width: 896px) 100vw, 896px"
                // Note: max-w-2xl would resolve to the theme's --spacing-2xl (3rem), so use an explicit width.
                className="w-full max-w-[42rem] h-auto mx-auto rounded-xl border border-gray-200 dark:border-slate-700 shadow-lg"
            />
            {caption && (
                <figcaption className="mt-3 text-center text-sm text-gray-500 dark:text-gray-400">{caption}</figcaption>
            )}
        </figure>
    );
}
