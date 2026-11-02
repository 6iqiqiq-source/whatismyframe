/**
 * 사진 관련 서버 액션
 *
 * 서버 컴포넌트에서 직접 Supabase 조회
 */

import { createClient } from '@/lib/supabase/server'
import type { Photo } from '@/lib/types/photo'

/**
 * 공개 사진 목록 조회 (display_order 오름차순)
 */
export async function getPhotos(): Promise<Photo[]> {
  const supabase = await createClient()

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
