import { NextResponse } from 'next/server';
import { fetchAllPages, UdemyError } from '../../../utils/udemy';

const SORT_OPTIONS = new Set(['-last_accessed', 'title', '-title', '-enroll_time', 'enroll_time']);

/**
 * POST { cookie, search?, sort? } -> every course the account is enrolled in
 * (all pages, up to 20 x 100), in Udemy's list shape: { count, next, previous, results }.
 */
export async function POST(request: Request) {
  try {
    const { cookie, search = '', sort = '-last_accessed' } = await request.json();

    if (!cookie) {
      return NextResponse.json(
        { error: 'Cookie is required' },
        { status: 400 }
      );
    }

    const queryParams = new URLSearchParams({
      page: '1',
      page_size: '100',
      ordering: SORT_OPTIONS.has(sort) ? sort : '-last_accessed',
      'fields[course]': 'completion_ratio,image_240x135,image_480x270,num_collections,published_title,title,tracking_id,url',
    });

    if (typeof search === 'string' && search) {
      queryParams.set('search', search.slice(0, 200));
    }

    const { results, count } = await fetchAllPages<unknown>(
      `https://www.udemy.com/api-2.0/users/me/subscribed-courses/?${queryParams}`,
      cookie
    );
    return NextResponse.json({ count: count ?? results.length, next: null, previous: null, results });
  } catch (error) {
    if (error instanceof UdemyError) {
      return NextResponse.json(
        { error: error.status === 401 ? 'Invalid cookie' : 'Failed to fetch courses' },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
