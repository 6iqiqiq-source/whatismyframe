/**
 * 에러 페이지
 *
 * 데이터 조회 실패 등 예기치 않은 오류 시 표시
 */

"use client"

import { useEffect } from 'react'
import { Button } from '@/components/ui/button'

export default function Error({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string }
  unstable_retry: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <main className="flex h-dvh flex-col items-center justify-center gap-4 text-center">
      <p className="text-lg text-muted-foreground">
        사진을 불러오지 못했습니다
      </p>
      <Button variant="outline" onClick={() => unstable_retry()}>
        다시 시도
      </Button>
    </main>
  )
}
