import { describe, expect, it } from 'vitest';

import {
  getAsciiDocReferenceCompletionContext,
} from '../../../src/language/asciidocReferenceContext';

describe('AsciiDoc reference completion context', (): void => {
  it.each([
    ['include::parts/cha', 'include', 'parts/cha'],
    ['include::', 'include', ''],
    ['include::章節 一/', 'include', '章節 一/'],
    ['image::images/lo', 'image', 'images/lo'],
    ['image::images/封面 草稿', 'image', 'images/封面 草稿'],
    ['image:icons/lo', 'image', 'icons/lo'],
    ['xref:guide.adoc#in', 'xref', 'guide.adoc#in'],
  ] as const)('parses %s', (line, kind, target): void => {
    expect(getAsciiDocReferenceCompletionContext(line, line.length)).toEqual({
      kind,
      target,
      shorthand: false,
      replacementStart: line.length - target.length,
      replacementEnd: line.length,
    });
  });

  it('parses shorthand xrefs without replacing the delimiters', (): void => {
    const line = 'See <<intro';

    expect(getAsciiDocReferenceCompletionContext(line, line.length)).toEqual({
      kind: 'xref',
      target: 'intro',
      shorthand: true,
      replacementStart: 6,
      replacementEnd: 11,
    });
  });

  it('does not offer path completion in normal prose, completed macros, or escaped prefixes', (): void => {
    expect(getAsciiDocReferenceCompletionContext('normal prose', 12)).toBeUndefined();
    expect(getAsciiDocReferenceCompletionContext('include::part.adoc[]', 20)).toBeUndefined();
    expect(getAsciiDocReferenceCompletionContext('image:: ', 8)).toBeUndefined();
    expect(getAsciiDocReferenceCompletionContext('\\include::part.adoc', 19)).toBeUndefined();
    expect(getAsciiDocReferenceCompletionContext('my-image::logo.png', 18)).toBeUndefined();
    expect(getAsciiDocReferenceCompletionContext('\\xref:guide.adoc', 16)).toBeUndefined();
    expect(getAsciiDocReferenceCompletionContext('\\<<intro', 8)).toBeUndefined();
  });
});
