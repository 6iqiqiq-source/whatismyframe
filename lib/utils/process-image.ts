/**
 * 업로드 이미지 변환 (서버 전용)
 *
 * 표시본(긴 변 2560px WebP) + 썸네일(400px WebP) + 블러 미리보기 생성
 */

import sharp from 'sharp'

const MAX_DISPLAY_SIZE = 2560
const THUMBNAIL_WIDTH = 400
const BLUR_WIDTH = 16
const ALLOWED_FORMATS = ['jpeg', 'png', 'webp']

export async function processImage(input: Buffer) {
  const { format } = await sharp(input).metadata()

  if (!ALLOWED_FORMATS.includes(format)) {
    throw new Error(`지원하지 않는 이미지 형식입니다: ${format}`)
  }

  const { data: display, info } = await sharp(input)
    .autoOrient()
    .resize(MAX_DISPLAY_SIZE, MAX_DISPLAY_SIZE, {
      fit: 'inside',
      withoutEnlargement: true,
    })
    .webp({ quality: 82 })
    .toBuffer({ resolveWithObject: true })

  const thumbnail = await sharp(input)
    .autoOrient()
    .resize(THUMBNAIL_WIDTH, null, { withoutEnlargement: true })
    .webp({ quality: 80 })
    .toBuffer()

  const blur = await sharp(input)
    .autoOrient()
    .resize(BLUR_WIDTH)
    .webp({ quality: 20 })
    .toBuffer()

  return {
    display,
    thumbnail,
    blurDataUrl: `data:image/webp;base64,${blur.toString('base64')}`,
    width: info.width,
    height: info.height,
  }
}
