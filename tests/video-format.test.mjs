import test from 'node:test';
import assert from 'node:assert/strict';
import {videoEncoding} from '../dist/video-format.mjs';
test('prefers MP4 when the browser supports it',()=>assert.equal(videoEncoding(1200,800,()=>true).extension,'mp4'));
test('labels WebM fallback truthfully',()=>assert.equal(videoEncoding(1200,800,type=>type.startsWith('video/webm')).extension,'webm'));
test('preserves odd source dimensions with WebM',()=>assert.equal(videoEncoding(1201,801,()=>true).extension,'webm'));
test('reports an unavailable encoder',()=>assert.equal(videoEncoding(1200,800,()=>false),null));
test('WebM can be explicitly selected without trying MP4',()=>assert.equal(videoEncoding(1920,1080,()=>true,'webm').extension,'webm'));
test('large exports do not force an undersized H.264 profile',()=>assert.equal(videoEncoding(4920,2768,()=>true).mimeType,'video/mp4'));
