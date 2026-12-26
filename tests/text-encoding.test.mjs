import test from 'node:test';
import assert from 'node:assert/strict';
import { findEncodingDefect } from '../src/lib/text-encoding.mjs';
test('detects the exact HTTP client mojibake and Windows-1252 variants',()=>{
  for(const original of ['HTTP 客户端','视觉编码器 · 32 层','→','×','·']){
    const bytes=Buffer.from(original,'utf8');
    assert(findEncodingDefect(bytes.toString('latin1')),original);
    assert(findEncodingDefect(new TextDecoder('windows-1252').decode(bytes)),original);
  }
});
test('detects whitespace-normalized and truncated mojibake, even in valid UTF-8',()=>{
  const bad=Buffer.from('共享','utf8').toString('latin1').replaceAll('\u00a0',' ');
  assert(findEncodingDefect(bad));
  assert(findEncodingDefect('短期'+Buffer.from('内','utf8').toString('latin1').slice(0,2)));
  assert(findEncodingDefect('意外�字符'));
});
test('preserves readable Chinese, multilingual text, equations, and explicitly illustrated replacement symbols',()=>{
  for(const s of ['HTTP 客户端 → Tokenizer（2 段）','École · naïve · café','QKᵀ / √D · θ=1e7','替换字符 <code>�</code>','本轮 new_text = AB�','图中的 AB� → AB中 是纯文本偏移例子'])assert.equal(findEncodingDefect(s),null,s);
});
