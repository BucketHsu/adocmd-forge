import { describe, expect, it } from 'vitest';

import {
  parseDocumentReferences,
  parseExplicitAnchorDefinitions,
  parseExplicitAnchors,
} from '../../../src/diagnostics/linkReferenceParser';

describe('link reference parser', (): void => {
  it('忽略註解與混用分隔線的範例，保留含空格路徑的精確位置', (): void => {
    const source = [
      '// image::missing.png[]', '////', '[[ignored]]', '////',
      '-----', '....', 'include::missing.adoc[]', '-----',
      'image::images/封面 草稿.png[]', 'include::章節 一.adoc[]',
    ].join('\n');
    const refs = parseDocumentReferences({ source, kind: 'asciidoc' });
    expect(refs.map(ref => ref.target)).toEqual(['images/封面 草稿.png', '章節 一.adoc']);
    for (const ref of refs) {
      expect(source.split('\n')[ref.range.start.line]?.slice(
        ref.range.start.character, ref.range.end.character,
      )).toBe(ref.target);
    }
    expect(parseExplicitAnchors(source, 'asciidoc').has('ignored')).toBe(false);
  });

  it('解析 Markdown link/image，保留 target range 並忽略 fenced code', (): void => {
    const source = [
      '# Guide',
      '',
      '[Guide](guide.md#intro)',
      '![Logo](images/logo.png "Logo")',
      '',
      '```markdown',
      '[Ignored](missing.md)',
      '![Ignored](missing.png)',
      '```',
      '',
      '[External](https://example.com/docs)',
      '[Spaced](<other file.md#section>)',
    ].join('\n');

    const references = parseDocumentReferences({ source, kind: 'markdown' });
    expect(references.map(({ kind, target, range }) => ({
      kind,
      target,
      range,
    }))).toEqual([
      {
        kind: 'link',
        target: 'guide.md#intro',
        range: {
          start: { line: 2, character: 8 },
          end: { line: 2, character: 22 },
        },
      },
      {
        kind: 'image',
        target: 'images/logo.png',
        range: {
          start: { line: 3, character: 8 },
          end: { line: 3, character: 23 },
        },
      },
      {
        kind: 'link',
        target: 'https://example.com/docs',
        range: {
          start: { line: 10, character: 11 },
          end: { line: 10, character: 35 },
        },
      },
      {
        kind: 'link',
        target: 'other file.md#section',
        range: {
          start: { line: 11, character: 10 },
          end: { line: 11, character: 31 },
        },
      },
    ]);
  });

  it('解析 AsciiDoc link/xref/include/image、shorthand xref，且忽略 source block', (): void => {
    const source = [
      'link:guide.adoc#intro[指南]',
      'xref:guide.adoc#intro[指南]',
      'include::parts/chapter.adoc[leveloffset=+1]',
      'image::images/logo.png[Logo]',
      'image:images/inline-logo.png[Inline logo]',
      '<<#intro,Introduction>>',
      '<<overview>>',
      '----',
      'xref:missing.adoc[Ignored]',
      '----',
    ].join('\n');

    const references = parseDocumentReferences({ source, kind: 'asciidoc' });
    expect(references.map(({ kind, target }) => ({ kind, target }))).toEqual([
      { kind: 'link', target: 'guide.adoc#intro' },
      { kind: 'xref', target: 'guide.adoc#intro' },
      { kind: 'include', target: 'parts/chapter.adoc' },
      { kind: 'image', target: 'images/logo.png' },
      { kind: 'image', target: 'images/inline-logo.png' },
      { kind: 'xref', target: '#intro' },
      { kind: 'xref', target: '#overview' },
    ]);
    expect(references[0]?.range).toEqual({
      start: { line: 0, character: 5 },
      end: { line: 0, character: 21 },
    });
  });

  it('解析 Markdown 與 AsciiDoc explicit anchors，排除 fenced code', (): void => {
    const markdown = parseExplicitAnchors([
      '<a id="ignored-html"></a>',
      '{#markdown-anchor}',
      '```',
      '{#ignored}',
      '```',
    ].join('\n'), 'markdown');
    const asciidoc = parseExplicitAnchors([
      '[[chapter-one]]',
      '[#styled-anchor]',
      'anchor:macro-anchor[]',
      '....',
      '[[ignored]]',
      '....',
    ].join('\n'), 'asciidoc');

    expect([...markdown]).toEqual(['markdown-anchor']);
    expect([...asciidoc]).toEqual([
      'chapter-one',
      'styled-anchor',
      'macro-anchor',
    ]);
  });

  it('保留 explicit anchor 可供改名的精確範圍', (): void => {
    const definitions = parseExplicitAnchorDefinitions([
      '[[chapter-one,Chapter One]]',
      '[#styled-anchor]',
      'anchor:macro-anchor[]',
    ].join('\n'), 'asciidoc');

    expect(definitions).toEqual([
      {
        id: 'chapter-one',
        range: {
          start: { line: 0, character: 2 },
          end: { line: 0, character: 13 },
        },
      },
      {
        id: 'styled-anchor',
        range: {
          start: { line: 1, character: 2 },
          end: { line: 1, character: 15 },
        },
      },
      {
        id: 'macro-anchor',
        range: {
          start: { line: 2, character: 7 },
          end: { line: 2, character: 19 },
        },
      },
    ]);
  });

  it('計算與巨集名稱重疊目標的精確位置並忽略跳脫、連字號前綴與 anchor 逗號後屬性', (): void => {
    const source = [
      'link:link[label]',
      'image:image[alt]',
      'xref:xref[label]',
      '<<intro,intro>>',
      '\\xref:ignored.adoc[]',
      '\\<<ignored>>',
      'my-link:ignored.adoc[]',
      'my-image:ignored.png[]',
      'my-xref:ignored.adoc[]',
    ].join('\n');

    const refs = parseDocumentReferences({ source, kind: 'asciidoc' });
    expect(refs).toEqual([
      {
        kind: 'link',
        target: 'link',
        range: { start: { line: 0, character: 5 }, end: { line: 0, character: 9 } },
      },
      {
        kind: 'image',
        target: 'image',
        range: { start: { line: 1, character: 6 }, end: { line: 1, character: 11 } },
      },
      {
        kind: 'xref',
        target: 'xref',
        range: { start: { line: 2, character: 5 }, end: { line: 2, character: 9 } },
      },
      {
        kind: 'xref',
        target: '#intro',
        range: { start: { line: 3, character: 2 }, end: { line: 3, character: 7 } },
      },
    ]);

    expect(parseExplicitAnchorDefinitions('[#styled-anchor,Caption]', 'asciidoc')).toEqual([
      {
        id: 'styled-anchor',
        range: { start: { line: 0, character: 2 }, end: { line: 0, character: 15 } },
      },
    ]);
  });
});
