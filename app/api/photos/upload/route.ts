/**
 * 사진 등록 API
 *
 * POST: 인증 → 임시 파일 조회 → Sharp 변환 → Storage → DB INSERT → 임시 파일 삭제
 * 파일은 브라우저가 upload-url에서 받은 서명 URL로 먼저 올려둔다.
 */

import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import type { Photo } from '@/lib/types/photo'
import { isValidFileSize } from '@/lib/utils/image'
import { processImage } from '@/lib/utils/process-image'

const BUCKET_NAME = 'photos-bucket'
const TEMP_PATH_PATTERN = /^uploads\/[0-9a-f-]{36}$/
const IMMUTABLE_CACHE_SECONDS = '31536000'

export async function POST(request: Request) {
  const supabase = await createClient()

  // 인증 체크
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: '인증이 필요합니다.' }, { status: 401 })
  }

  const { path: tempPath } = (await request.json()) as { path: string }

  if (typeof tempPath !== 'string' || !TEMP_PATH_PATTERN.test(tempPath)) {
    return NextResponse.json(
      { error: '잘못된 파일 경로입니다.' },
      { status: 400 }
    )
  }

  try {
    // 임시 파일 조회
    const { data: tempUrl } = supabase.storage
      .from(BUCKET_NAME)
      .getPublicUrl(tempPath)
    const tempFile = await fetch(tempUrl.publicUrl, { cache: 'no-store' })

    if (!tempFile.ok) {
      return NextResponse.json(
        { error: '업로드된 파일을 찾을 수 없습니다.' },
        { status: 400 }
      )
    }

    const buffer = Buffer.from(await tempFile.arrayBuffer())

    if (!isValidFileSize(buffer.length)) {
      return NextResponse.json(
        { error: '파일 크기가 10MB를 초과합니다.' },
        { status: 400 }
      )
    }

    // 표시본 + 썸네일 + 블러 생성
    let processed: Awaited<ReturnType<typeof processImage>>
    try {
      processed = await processImage(buffer)
    } catch {
      return NextResponse.json(
        { error: '이미지를 변환할 수 없습니다. (JPG, PNG, WEBP만 가능)' },
        { status: 400 }
      )
    }

    const fileId = crypto.randomUUID()
    const displayPath = `display/${fileId}.webp`
    const thumbnailPath = `thumbnails/${fileId}_thumb.webp`

    // 표시본 업로드
    const { error: displayError } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(displayPath, processed.display, {
        contentType: 'image/webp',
        cacheControl: IMMUTABLE_CACHE_SECONDS,
        upsert: false,
      })

    if (displayError) {
      return NextResponse.json(
        { error: `표시본 업로드 실패: ${displayError.message}` },
        { status: 500 }
      )
    }

    // 썸네일 업로드
    const { error: thumbnailError } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(thumbnailPath, processed.thumbnail, {
        contentType: 'image/webp',
        cacheControl: IMMUTABLE_CACHE_SECONDS,
        upsert: false,
      })

    if (thumbnailError) {
      // 썸네일 업로드 실패 시 표시본 롤백
      await supabase.storage.from(BUCKET_NAME).remove([displayPath])
      return NextResponse.json(
        { error: `썸네일 업로드 실패: ${thumbnailError.message}` },
        { status: 500 }
      )
    }

    // Public URL 생성 (동기)
    const { data: displayUrl } = supabase.storage
      .from(BUCKET_NAME)
      .getPublicUrl(displayPath)

    const { data: thumbnailUrl } = supabase.storage
      .from(BUCKET_NAME)
      .getPublicUrl(thumbnailPath)

    // display_order: 기존 최대값 + 1
    const { data: maxOrderData } = await supabase
      .from('photos')
      .select('display_order')
      .order('display_order', { ascending: false })
      .limit(1)
      .single<{ display_order: number }>()

    const displayOrder = (maxOrderData?.display_order ?? 0) + 1

    // DB INSERT
    const { data: photo, error: insertError } = await supabase
      .from('photos')
      .insert({
        image_url: displayUrl.publicUrl,
        thumbnail_url: thumbnailUrl.publicUrl,
        blur_data_url: processed.blurDataUrl,
        width: processed.width,
        height: processed.height,
        file_size: processed.display.length,
        display_order: displayOrder,
      })
      .select()
      .single<Photo>()

    if (insertError) {
      // DB 실패 시 Storage 롤백
      await supabase.storage
        .from(BUCKET_NAME)
        .remove([displayPath, thumbnailPath])
      return NextResponse.json(
        { error: `DB 저장 실패: ${insertError.message}` },
        { status: 500 }
      )
    }

    // 메인 페이지 캐시 갱신
    revalidatePath('/')

    return NextResponse.json(photo, { status: 201 })
  } catch (error) {
    console.error('업로드 오류:', error)
    return NextResponse.json(
      { error: '서버 오류가 발생했습니다.' },
      { status: 500 }
    )
  } finally {
    // 성공/실패와 무관하게 임시 파일 정리
    const { error: cleanupError } = await supabase.storage
      .from(BUCKET_NAME)
      .remove([tempPath])
    if (cleanupError) {
      console.error('임시 파일 삭제 실패:', cleanupError.message)
    }
  }
}
