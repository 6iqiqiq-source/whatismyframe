/**
 * Next.js 미들웨어
 *
 * 어드민과 API 요청에 대해 Supabase 세션을 업데이트하고 인증을 확인합니다.
 * 공개 페이지는 정적 캐시를 위해 제외합니다.
 */

import { type NextRequest } from 'next/server'
import { updateSession } from '@/lib/supabase/middleware'

export async function middleware(request: NextRequest) {
  return await updateSession(request)
}

export const config = {
  matcher: ['/admin/:path*', '/api/:path*'],
}
