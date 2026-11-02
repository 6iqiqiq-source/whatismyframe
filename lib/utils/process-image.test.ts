/**
 * 업로드 이미지 변환 테스트
 */

import assert from 'node:assert/strict'
import { test } from 'node:test'
import sharp from 'sharp'
import { processImage } from './process-image'

function createImage(width: number, height: number) {
  return sharp({
    create: { width, height, channels: 3, background: '#336699' },
  })
}

test('가로 사진은 긴 변을 2560px로 줄이고 WebP로 변환한다', async () => {
  const input = await createImage(4000, 3000).jpeg().toBuffer()
  const result = await processImage(input)
  const display = await sharp(result.display).metadata()

  assert.equal(display.format, 'webp')
  assert.equal(display.width, 2560)
  assert.equal(display.height, 1920)
  assert.equal(result.width, 2560)
  assert.equal(result.height, 1920)
})

test('세로 사진도 긴 변 기준으로 줄인다', async () => {
  const input = await createImage(3000, 4000).png().toBuffer()
  const result = await processImage(input)

  assert.equal(result.width, 1920)
  assert.equal(result.height, 2560)
})

test('작은 사진은 확대하지 않는다', async () => {
  const input = await createImage(1146, 1726).png().toBuffer()
  const result = await processImage(input)

  assert.equal(result.width, 1146)
  assert.equal(result.height, 1726)
})

test('EXIF 회전 정보를 표시본과 썸네일에 반영한다', async () => {
  const input = await createImage(1200, 800)
    .withMetadata({ orientation: 6 })
    .jpeg()
    .toBuffer()
  const result = await processImage(input)
  const thumbnail = await sharp(result.thumbnail).metadata()

  assert.equal(result.width, 800)
  assert.equal(result.height, 1200)
  assert.equal(thumbnail.width, 400)
  assert.equal(thumbnail.height, 600)
})

test('썸네일은 400px WebP, 블러는 작은 data URL로 만든다', async () => {
  const input = await createImage(1200, 800).jpeg().toBuffer()
  const result = await processImage(input)
  const thumbnail = await sharp(result.thumbnail).metadata()

  assert.equal(thumbnail.format, 'webp')
  assert.equal(thumbnail.width, 400)
  assert.match(result.blurDataUrl, /^data:image\/webp;base64,/)
  assert.ok(result.blurDataUrl.length < 1000)
})

test('허용하지 않는 형식과 이미지가 아닌 파일은 거부한다', async () => {
  const gif = await createImage(10, 10).gif().toBuffer()

  await assert.rejects(processImage(gif))
  await assert.rejects(processImage(Buffer.from('not an image')))
})
