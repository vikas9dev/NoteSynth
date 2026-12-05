import { generateStructuredNotes, AiOptions } from './llmService';
import { createLogger, redactUrl } from './logger';

const log = createLogger('udemy');

export interface LectureInfo {
  chapterTitle: string;
  lectureTitle: string;
  content: string;
  objectIndex: number;
  llmSuccess: boolean;
  llmProvider?: string;
  /** Why AI generation failed, when llmSuccess is false. */
  llmError?: string;
  /** False when Udemy has no English captions for the lecture. */
  captionsFound: boolean;
}

export interface CourseInfo {
  title: string;
  chapters: Array<{
    title: string;
    objectIndex: number;
    lectures: Array<{
      id: string;
      title: string;
      objectIndex: number;
    }>;
  }>;
}

const UDEMY_API = 'https://www.udemy.com/api-2.0';
const MAX_PAGES = 20;

/** Udemy course and lecture IDs are numeric; anything else could steer the cookie to another API path. */
export function isValidUdemyId(id: unknown): id is string {
  return typeof id === 'string' && /^\d{1,12}$/.test(id);
}

export class UdemyError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

function udemyHeaders(cookie: string): HeadersInit {
  return {
    'Content-Type': 'application/json',
    Cookie: cookie,
    Accept: 'application/json, text/plain, */*',
  };
}

/**
 * Fetches every page of a Udemy API list, following `next` links (only on
 * www.udemy.com, so the cookie never goes elsewhere). Stops after MAX_PAGES.
 */
export async function fetchAllPages<T>(
  firstUrl: string,
  cookie: string
): Promise<{ results: T[]; count?: number; course?: { title?: string } }> {
  const results: T[] = [];
  let count: number | undefined;
  let course: { title?: string } | undefined;
  let url: string | null = firstUrl;
  for (let page = 0; url && page < MAX_PAGES; page++) {
    const response: Response = await fetch(url, { headers: udemyHeaders(cookie) });
    if (!response.ok) {
      if (response.status === 401 || response.status === 403) {
        throw new UdemyError('Invalid cookie', 401);
      }
      throw new UdemyError(
        `Udemy request failed: ${response.status} ${response.statusText}`,
        response.status === 404 ? 404 : 502
      );
    }
    const data = await response.json();
    results.push(...(Array.isArray(data.results) ? data.results : []));
    count ??= typeof data.count === 'number' ? data.count : undefined;
    course ??= data.course;
    const next: unknown = data.next;
    url = typeof next === 'string' && next.startsWith(`${UDEMY_API}/`) ? next : null;
  }
  return { results, count, course };
}

export interface CurriculumItem {
  _class: string;
  id: number;
  title: string;
  object_index: number;
  [key: string]: unknown;
}

/**
 * All chapters and lectures of a course, in order. Lectures that come before
 * the first chapter are put under a default "Introduction" chapter so they
 * aren't dropped.
 */
export async function fetchCurriculum(
  courseId: string,
  cookie: string
): Promise<{ results: CurriculumItem[]; courseTitle?: string }> {
  if (!isValidUdemyId(courseId)) throw new UdemyError('Invalid course ID', 400);
  const { results, course } = await fetchAllPages<CurriculumItem>(
    `${UDEMY_API}/courses/${courseId}/subscriber-curriculum-items?curriculum_types=chapter,lecture&page_size=1000&fields[lecture]=title,object_index&fields[chapter]=title,object_index`,
    cookie
  );
  const items = results.filter((item) => item._class === 'chapter' || item._class === 'lecture');
  if (items.length > 0 && items[0]._class !== 'chapter') {
    items.unshift({ _class: 'chapter', id: 0, title: 'Introduction', object_index: 0 });
  }
  return { results: items, courseTitle: course?.title };
}

export async function getCourseInfo(courseId: string, cookie: string): Promise<CourseInfo | null> {
  try {
    const { results, courseTitle } = await fetchCurriculum(courseId, cookie);

    // Process the curriculum items to organize chapters and lectures
    let currentChapter: CourseInfo['chapters'][number] | null = null;
    const chapters: CourseInfo['chapters'] = [];

    for (const item of results) {
      if (item._class === 'chapter') {
        currentChapter = {
          title: item.title,
          objectIndex: item.object_index,
          lectures: []
        };
        chapters.push(currentChapter);
      } else if (item._class === 'lecture' && currentChapter) {
        currentChapter.lectures.push({
          id: item.id.toString(),
          title: item.title,
          objectIndex: item.object_index
        });
      }
    }

    return {
      title: courseTitle || 'Udemy Course',
      chapters
    };
  } catch (error) {
    log.error('Failed to fetch course info', { courseId, error });
    return null;
  }
}

export async function getLectureInfo(
  courseId: string,
  lectureId: string,
  cookie: string,
  preFetchedCourseInfo?: CourseInfo,
  customPrompt?: string,
  skipAI?: boolean,
  aiOptions?: AiOptions
): Promise<LectureInfo | null> {
  try {
    if (!isValidUdemyId(courseId) || !isValidUdemyId(lectureId)) {
      throw new Error('Invalid course or lecture ID');
    }
    // Use pre-fetched course info if available, otherwise fetch it
    const courseInfo = preFetchedCourseInfo || await getCourseInfo(courseId, cookie);
    if (!courseInfo) {
      throw new Error('Failed to fetch course structure');
    }

    // Find the chapter and lecture info from the course structure
    let chapterInfo: { title: string; objectIndex: number } | null = null;
    let lectureInfo: { title: string; objectIndex: number } | null = null;

    // Since lectures follow their chapters, we can find both chapter and lecture
    for (const chapter of courseInfo.chapters) {
      const lecture = chapter.lectures.find(l => l.id === lectureId);
      if (lecture) {
        chapterInfo = { title: chapter.title, objectIndex: chapter.objectIndex };
        lectureInfo = { title: lecture.title, objectIndex: lecture.objectIndex };
        break;
      }
    }

    if (!chapterInfo || !lectureInfo) {
      throw new Error(`Could not find chapter/lecture info for lecture ${lectureId}`);
    }

    // Get the lecture captions
    const response = await fetch(
      `${UDEMY_API}/users/me/subscribed-courses/${courseId}/lectures/${lectureId}/?fields[asset]=captions`,
      { headers: udemyHeaders(cookie) }
    );

    if (!response.ok) {
      throw new Error(`Failed to fetch lecture captions: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();

    // Get English captions if available
    let content = '';
    let llmSuccess = true;  // Default true, set false on failure
    let llmProvider: string | undefined;
    let llmError: string | undefined;
    if (data.asset?.captions?.length > 0) {
      // Find the English caption - it should be a complete object with url
      const englishCaption = data.asset.captions.find((c: unknown) =>
        typeof c === 'object' && c !== null && 'locale_id' in c && 'url' in c && 'status' in c &&
        c.locale_id === 'en_US' && c.url && c.status === 1
      );

      if (englishCaption?.url) {
        log.info('Fetching captions', { lectureId, url: redactUrl(englishCaption.url) });
        const captionResponse = await fetch(englishCaption.url);
        if (!captionResponse.ok) {
          throw new Error(`Failed to fetch caption file: ${captionResponse.status} ${captionResponse.statusText}`);
        }
        const vttContent = await captionResponse.text();

        // Convert VTT content to markdown
        const markdownContent = convertVttToMarkdown(vttContent);

        if (skipAI) {
          // Skip AI processing - return raw captions with heading
          content = `## ${lectureInfo.title}\n\n${markdownContent}`;
          llmSuccess = true;
          llmProvider = 'none';
        } else {
          // Generate structured notes using AI
          // Never lose the captions if AI generation fails unexpectedly.
          try {
            const result = await generateStructuredNotes(markdownContent, lectureInfo.title, customPrompt, aiOptions);
            content = result.content;
            llmSuccess = result.llmSuccess;
            llmProvider = result.provider;
            llmError = result.error;
          } catch (error) {
            log.error('AI note generation failed, using raw captions', { lectureId, error });
            content = `## ${lectureInfo.title}\n\n${markdownContent}`;
            llmSuccess = false;
            llmError = error instanceof Error ? error.message : 'AI note generation failed';
          }
        }
      } else {
        log.warn('No English captions found', { lectureId, locales: data.asset.captions.map((c: { locale_id?: string }) => c.locale_id) });
      }
    }

    const captionsFound = Boolean(content);
    if (!captionsFound) {
      content = `## ${lectureInfo.title}\n\nNo captions available for this lecture.`;
      llmSuccess = false;
    }

    return {
      chapterTitle: chapterInfo.title,
      lectureTitle: lectureInfo.title,
      content,
      objectIndex: lectureInfo.objectIndex,
      llmSuccess,
      llmProvider,
      llmError,
      captionsFound
    };
  } catch (error) {
    log.error('Failed to fetch lecture', { courseId, lectureId, error });
    return null;
  }
}

function convertVttToMarkdown(vttContent: string): string {
  // Split VTT content into lines
  const lines = vttContent.split('\n');
  let markdown = '';
  let currentText = '';

  // Skip WebVTT header
  let i = 0;
  while (i < lines.length && !lines[i].includes('-->')) {
    i++;
  }

  // Process each caption
  for (; i < lines.length; i++) {
    const line = lines[i].trim();

    // Skip timestamp lines and empty lines
    if (line.includes('-->') || line === '') {
      if (currentText) {
        markdown += currentText + '\n\n';
        currentText = '';
      }
      continue;
    }

    // Add non-empty lines to current text
    if (line) {
      currentText += (currentText ? ' ' : '') + line;
    }
  }

  // Add any remaining text
  if (currentText) {
    markdown += currentText + '\n\n';
  }

  return markdown.trim();
} 