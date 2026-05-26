/**
 * QueryParser — "[Kutch]" → region name + zoom hints.
 */

import type { ParsedQuery } from '@/types';

export class QueryParser {
  parse(raw: string): ParsedQuery {
    const trimmed = raw.trim();
    const bracketed = /^\[(.+)\]$/.exec(trimmed);
    const regionName = (bracketed?.[1] ?? trimmed).trim();

    let zoomHint: ParsedQuery['zoomHint'] = 'region';
    if (/globe|world|earth/i.test(trimmed)) zoomHint = 'globe';
    if (/detail|street|voxel/i.test(trimmed)) zoomHint = 'detail';

    return { raw: trimmed, regionName, zoomHint };
  }
}
