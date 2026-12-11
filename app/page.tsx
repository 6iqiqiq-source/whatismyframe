/**
 * 메인 페이지
 *
 * 공개 슬라이드쇼 갤러리
 */

import { getPhotos } from '@/lib/actions/photos'
import { Slideshow } from '@/components/slideshow/Slideshow'

// 정적 페이지로 캐시하고 1시간마다 갱신 (업로드/삭제 시에는 즉시 갱신)
export const revalidate = 3600

export default async function Home() {
  const photos = await getPhotos()

  return (
    <main className="h-dvh bg-background overflow-hidden">
      <Slideshow photos={photos} />
    </main>
  )
}
