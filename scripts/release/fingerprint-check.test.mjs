import assert from 'node:assert/strict'
import {test} from 'node:test'
import {diffSources} from './fingerprint-check.mjs'

const file = (filePath, hash) => ({type: 'file', filePath, hash})
const pkg = (name, version, hash) => ({type: 'package', name, version, filePath: `x/${hash}`, hash})

void test('no lines when every source hash matches', () => {
  const sources = [file('.gitignore', 'a'), {type: 'contents', id: 'expoConfig', hash: 'b'}]
  assert.deepEqual(diffSources(sources, sources), [])
})

void test('names added, removed and changed sources; a package by name across versions', () => {
  const before = [file('.gitignore', 'a'), pkg('expo-image', '1.0.0', 'p1'), file('gone', 'g')]
  const after = [file('.gitignore', 'b'), pkg('expo-image', '1.1.0', 'p2'), file('new', 'n')]
  assert.deepEqual(diffSources(before, after), [
    '~ .gitignore',
    '~ expo-image@1.0.0 -> expo-image@1.1.0',
    '+ new',
    '- gone',
  ])
})
