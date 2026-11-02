/**
 * 임시 업로드 URL 발급 API
 *
 * POST: 인증 → 검증 → 브라우저가 Storage로 직접 올릴 서명 URL 발급
 * Vercel 함수의 요청 크기 제한(약 4.5MB)을 피하기 위해 파일은 이 서버를 거치지 않는다.
 */

import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { isValidMimeType, isValidFileSize } from '@/lib/utils/image'

const BUCKET_NAME = 'photos-bucket'

export async function POST(request: Request) {
  const supabase = await createClient()

  // 인증 체크
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: '인증이 필요합니다.' }, { status: 401 })
  }

  const { type, size } = (await request.json()) as {
    type: string
    size: number
  }

  if (!isValidMimeType(type)) {
    return NextResponse.json(
      { error: '지원하지 않는 파일 형식입니다. (JPG, PNG, WEBP만 가능)' },
      { status: 400 }
    )
  }

  if (!isValidFileSize(size)) {
    return NextResponse.json(
      { error: '파일 크기가 10MB를 초과합니다.' },
      { status: 400 }
    )
  }

  const { data, error } = await supabase.storage
    .from(BUCKET_NAME)
    .createSignedUploadUrl(`uploads/${crypto.randomUUID()}`)

  if (error) {
    return NextResponse.json(
      { error: `업로드 준비 실패: ${error.message}` },
      { status: 500 }
    )
  }

  return NextResponse.json({ path: data.path, token: data.token })
}
