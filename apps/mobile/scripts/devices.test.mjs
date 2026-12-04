import assert from 'node:assert/strict'
import {test} from 'node:test'

import {avdOnImage, DEVICES} from './devices.mjs'

const IMAGE_37_2 = 'system-images;android-37.2;google_apis_ps16k;arm64-v8a'
const configIni = (sysdir) =>
  `AvdId=WhoCards_Duo\nhw.device.name=pixel_9_pro_fold\nimage.sysdir.1=${sysdir}\ntag.id=google_apis\n`

void test('the Android devices run the Android 37.2 image', () => {
  assert.equal(DEVICES.pixel.image, IMAGE_37_2)
  assert.equal(DEVICES.duo.image, IMAGE_37_2)
})

void test('an AVD on the image devices.mjs names is reused', () => {
  assert.equal(
    avdOnImage(configIni('system-images/android-37.2/google_apis_ps16k/arm64-v8a/'), IMAGE_37_2),
    true
  )
  assert.equal(
    avdOnImage(configIni('system-images/android-37.2/google_apis_ps16k/arm64-v8a'), IMAGE_37_2),
    true
  )
})

void test('an AVD on another image is recreated', () => {
  assert.equal(
    avdOnImage(configIni('system-images/android-36/google_apis/arm64-v8a/'), IMAGE_37_2),
    false
  )
  assert.equal(
    avdOnImage(configIni('system-images/android-37.2/google_apis/arm64-v8a/'), IMAGE_37_2),
    false
  )
})

void test('an AVD whose config.ini names no image is recreated', () => {
  assert.equal(avdOnImage('AvdId=WhoCards_Duo\n', IMAGE_37_2), false)
})
