/**
 * 사진 관련 서버 액션
 *
 * 서버 컴포넌트에서 직접 Supabase 조회
 */

import { createClient } from '@supabase/supabase-js'
import type { Database } from '@/lib/types/database'
import type { Photo } from '@/lib/types/photo'

/**
 * 공개 사진 목록 조회 (display_order 오름차순)
 *
 * 공개 데이터라 쿠키 없는 클라이언트를 사용해 메인 페이지를 정적으로 캐시할 수 있게 한다
 */
export async function getPhotos(): Promise<Photo[]> {
  const supabase = createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false } }
  )

  const { data, error } = await supabase
    .from('photos')
    .select('id, image_url, thumbnail_url, blur_data_url, width, height, display_order')
    .order('display_order', { ascending: true })

  // 빈 목록을 반환하면 DB 장애가 "사진 없음"으로 보이므로 에러 페이지로 넘긴다
  if (error) {
    throw new Error(`사진 목록 조회 실패: ${error.message}`)
  }

  return (data as Photo[]) ?? []
}
