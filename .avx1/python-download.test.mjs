import assert from 'node:assert/strict'
import { test } from 'node:test'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import crypto from 'node:crypto'
import { Readable, Transform } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { stripTypeScriptTypes } from 'node:module'
import { fileURLToPath } from 'node:url'

test('Windows Desktop uses the same pinned Python for cache, network and extraction', async t => {
  const root = fileURLToPath(new URL('../', import.meta.url))
  const source = fs.readFileSync(path.join(root, 'src/main/utils/index.ts'), 'utf8')
  const body = stripTypeScriptTypes(source.slice(source.indexOf('const getPlatformString'), source.indexOf('export const installPython =')).replace(/^export /gm, ''))
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'desktop-python-'))
  t.after(() => fs.rmSync(directory, {recursive:true,force:true}))
  const fixture = Buffer.from('verified archive')
  const pin = JSON.parse(fs.readFileSync(path.join(root, '.avx1/toolchains.json'))).python
  let calls = 0
  let bytes = fixture
  const download = async url => {
    assert.equal(url, pin.url)
    calls++
    return new Response(bytes)
  }
  const runtime = new Function('app','os','path','fs','crypto','Readable','Transform','pipeline','fetch','getUserDataPath','log',
    body + '\nreturn { pythonDownload, downloadPython, verifyFileChecksum }')(
    {isPackaged:false,getAppPath:()=>root}, {platform:()=> 'win32',arch:()=> 'x64'}, path, fs, crypto,
    Readable, Transform, pipeline, download, () => directory, {info(){},error(){}})
  assert.deepEqual(runtime.pythonDownload(), pin)
  assert.equal(decodeURIComponent(new URL(pin.url).pathname.split('/').pop()), pin.asset)
  if (process.env.OWUI_TEST_PYTHON_ARCHIVE) {
    await runtime.verifyFileChecksum(process.env.OWUI_TEST_PYTHON_ARCHIVE, pin.sha256)
  }
  const mock = {...pin,sha256:crypto.createHash('sha256').update(fixture).digest('hex')}
  const cached = await runtime.downloadPython(mock)
  assert.equal(await runtime.downloadPython(mock), cached)
  assert.equal(calls,1)
  fs.writeFileSync(cached,'damaged')
  await runtime.downloadPython(mock)
  assert.equal(calls,2)
  await runtime.verifyFileChecksum(cached, mock.sha256)
  fs.unlinkSync(cached)
  bytes = Buffer.from('bad response')
  await assert.rejects(runtime.downloadPython(mock), /checksum mismatch/)
  assert.deepEqual(fs.readdirSync(directory),[])
})
