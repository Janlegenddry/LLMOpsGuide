import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { mergeRecords } from '../src/lib/radar-store.mjs';
import { inlineText, splitInternalLinks } from '../src/lib/report-inline.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const records = mergeRecords(JSON.parse(await readFile(join(root, 'src/content/radar.json'), 'utf8')), []).records;
const api = JSON.parse(await readFile(join(root, 'dist/api/radar.json'), 'utf8'));
const compact = text => text.replace(/\s+/g, ' ').trim();
const plain = html => html.replace(/<[^>]*>/g, '').replace(/&(?:amp|lt|gt|quot|apos|#39|#x27|#\d+|#x[\da-f]+);/gi, entity => {
  const values = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'", '&#39;': "'", '&#x27;': "'" };
  return values[entity] ?? String.fromCodePoint(parseInt(entity.slice(2, -1).replace(/^x/, ''), entity.startsWith('&#x') ? 16 : 10));
});
const anchors = html => [...html.matchAll(/<a\b([^>]*)>/g)].map(match => {
  const attrs = Object.fromEntries([...match[1].matchAll(/(?:^|\s)([\w:-]+)="([^"]*)"/g)].map(([,key,value]) => [key,plain(value)]));
  return attrs;
});
const safeExternal = a => a.target === '_blank' && new Set((a.rel || '').split(/\s+/)).has('noopener') && new Set((a.rel || '').split(/\s+/)).has('noreferrer');
let reports = 0, figures = 0, textChecks = 0, relationPlayers = 0, relations = 0, experimentPickers=0, provenanceLinks=0, sourceListLinks=0;
for (const record of records) {
  const html = await readFile(join(root, `dist/radar/${record.id}/index.html`), 'utf8');
  // The user must be able to open the exact original source, not merely see
  // a rendered citation number. Audit the actual SSR source list and every
  // visible in-report reference; never make this deterministic gate depend on
  // external network availability.
  const sourceBlock = html.match(/<ol\b[^>]*class="radar-sources"[^>]*>([\s\S]*?)<\/ol>/);
  assert.ok(sourceBlock, record.id+' missing source list');
  const sourceAnchors = anchors(sourceBlock[1]);
  assert.deepEqual(sourceAnchors.map(a=>a.href), record.sources.map(s=>s.url), record.id+' source list order or URL mismatch');
  assert.ok(sourceAnchors.every(safeExternal), record.id+' unsafe external source target');
  sourceListLinks += sourceAnchors.length;
  if (!record.report) {
    assert.ok(!html.includes('data-report-version='), `${record.id} falsely claims a report`);
    assert.ok(html.includes(record.kind === 'reading' ? '尚未解读' : '完整报告待补充'));
    continue;
  }
  reports++;
  assert.deepEqual(api.records.find(r => r.id === record.id).report, record.report, `${record.id} API lost report data`);
  assert.ok(html.includes('阅读完整报告') && html.includes('data-report-version="1"'));
  const text = compact(plain(html));
  const contains = value => { assert.ok(text.includes(compact(inlineText(value))), `${record.id} missing rendered text: ${value.slice(0, 50)}`); textChecks++; };
  contains(record.report.scope);
  const expectedCitationCounts=new Map(), actualCitationCounts=new Map();
  for(const a of anchors(html)) {
    const ref=a['aria-label']?.match(/^来源 (\d+)：/);
    if(!ref)continue;
    const index=Number(ref[1])-1;
    assert.ok(index>=0&&index<record.sources.length, record.id+' invalid rendered source index');
    assert.equal(a.href,record.sources[index].url,record.id+' incorrect rendered source URL '+(index+1));
    assert.ok(safeExternal(a),record.id+' unsafe provenance link target');
    actualCitationCounts.set(index,(actualCitationCounts.get(index)||0)+1);
    provenanceLinks++;
  }
  let expectedFigures = 0, expectedPlayers = 0, expectedRelations = 0;
  for (const section of record.report.sections) {
    assert.ok(html.includes(`id="report-${section.id}"`), `${record.id} missing section ${section.id}`);
    contains(section.title);
    for (const block of section.blocks) {
      for(const i of block.sourceIndices||[])expectedCitationCounts.set(i,(expectedCitationCounts.get(i)||0)+1);
      if(block.type==='table')for(const row of block.rows)for(const i of row.sourceIndices||[])expectedCitationCounts.set(i,(expectedCitationCounts.get(i)||0)+1);
      if (block.text) {
        contains(block.text);
        for (const part of splitInternalLinks(block.text)) if (part.path) assert.ok(html.includes(`href="/LLMOpsGuide${part.path}"`), `${record.id} missing base-aware internal link`);
      }
      if (block.title) contains(block.title);
      if (block.caption) contains(block.caption);
      if (block.items) block.items.forEach(contains);
      if (block.type === 'table') { block.columns.forEach(contains); block.rows.forEach(row => row.cells.forEach(contains)); }
      if (block.type === 'diagram') { expectedFigures++; if(block.edges.length)expectedPlayers++;expectedRelations+=block.edges.length; block.nodes.forEach(n => { contains(n.label); contains(n.detail); }); block.edges.forEach(e => contains(e.label)); }
      if (block.type === 'bars') { expectedFigures++; block.series.forEach(series => contains(series.label)); }
    }
  }
  for(const [i,count] of expectedCitationCounts)assert.ok((actualCitationCounts.get(i)||0)>=count, record.id+' lost visible provenance references for source '+(i+1));
  assert.equal((html.match(/data-report-figure="(?:diagram|bars)"/g) || []).length, expectedFigures, `${record.id} figure count mismatch`);
  assert.equal((html.match(/data-mechanism-replay(?:\s|>)/g)||[]).length,expectedPlayers,`${record.id} missing mechanism player`);
  assert.equal((html.match(/data-relation(?:\s|>)/g)||[]).length,expectedRelations,`${record.id} lost original graph relations`);
  assert.equal((html.match(/data-flow-edge="\d+"/g)||[]).length,expectedRelations,`${record.id} missing animation graph edge`);
  relationPlayers+=expectedPlayers;relations+=expectedRelations;
  const experiment=record.report.sections.find(s=>s.id==='experiments')?.blocks.find(b=>b.type==='table');
  if(experiment){assert.ok(html.includes('data-experiment-picker'),`${record.id} missing experiment selection`);assert.equal((html.match(/data-experiment-row="\d+"/g)||[]).length, experiment.rows.length);experimentPickers++;}
  const renderedFigures = html.match(/<figure\b[^>]*data-report-figure="(?:diagram|bars)"[^>]*>[\s\S]*?<\/figure>/g) || [];
  assert.equal(renderedFigures.length, expectedFigures);
  renderedFigures.forEach(figure => assert.ok(figure.includes('<svg') && figure.includes('role="img"') && figure.includes('<title') && figure.includes('<desc'), `${record.id} missing accessible SVG`));
  const elementIDs = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set(elementIDs).size, elementIDs.length, `${record.id} duplicate element or SVG IDs`);
  figures += expectedFigures;
}
console.log(JSON.stringify({ reports, figures, relationPlayers, relations, experimentPickers, textChecks, provenanceLinks, sourceListLinks, api: 'complete', undigested: records.length - reports }));
