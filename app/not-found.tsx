/**
 * 404 페이지
 */

import Link from 'next/link'

export default function NotFound() {
  return (
    <main className="flex h-dvh flex-col items-center justify-center gap-4 text-center">
      <p className="text-lg text-muted-foreground">
        페이지를 찾을 수 없습니다
      </p>
      <Link href="/" className="text-sm underline underline-offset-4">
        갤러리로 돌아가기
      </Link>
    </main>
  )
}
