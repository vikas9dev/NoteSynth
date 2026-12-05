import { NextResponse } from 'next/server';
import { fetchCurriculum, isValidUdemyId, UdemyError } from '../../../utils/udemy';

export async function POST(request: Request) {
  try {
    const { courseId, cookie } = await request.json();

    if (!courseId || !cookie) {
      return NextResponse.json(
        { error: 'Course ID and cookie are required' },
        { status: 400 }
      );
    }

    const id = String(courseId);
    if (!isValidUdemyId(id)) {
      return NextResponse.json({ error: 'Invalid course ID' }, { status: 400 });
    }

    // Every page of the curriculum, with a default chapter for leading lectures.
    const { results } = await fetchCurriculum(id, cookie);
    return NextResponse.json({ count: results.length, next: null, previous: null, results });
  } catch (error) {
    if (error instanceof UdemyError) {
      return NextResponse.json(
        { error: error.status === 401 ? 'Invalid cookie' : 'Failed to fetch curriculum' },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
