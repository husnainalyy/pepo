import { NextRequest, NextResponse } from 'next/server';
import { OpenAIIntegration } from '@/services/integrations/openai';

export async function POST(request: NextRequest) {
  try {
    const { query } = await request.json();
    if (!query || typeof query !== 'string') {
      return NextResponse.json({ error: 'Missing query' }, { status: 400 });
    }

    const openai = new OpenAIIntegration();
    // Reuse generateSearchTerms but request more and trim to 15 here
    const result = await openai.generateSearchTerms(query);

    if (!result.success || !result.data) {
      return NextResponse.json(
        { error: result.error || 'Failed to generate related terms' },
        { status: 500 }
      );
    }

    // Normalize: keep terms to max 3 words (prefer 2-3), dedupe, cap 15
    const base = (result.data as string[]).map((t) => String(t));

    const limitWords = (t: string) => {
      const words = t
        .replace(/[^\p{L}\p{N}\s'-]/gu, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .split(' ');
      if (words.length === 0) return '';
      return words.slice(0, Math.min(3, words.length)).join(' ');
    };

    const normalized = base
      .map(limitWords)
      .filter((t) => t.length > 0 && t.split(' ').length <= 3);

    // If we still need more, lightly vary by prefixing one qualifier, but keep <=3 words
    const qualifiers = ['best', 'cheap', 'premium'];
    const augmented: string[] = [];
    for (const t of normalized) {
      for (const q of qualifiers) {
        const candidate = limitWords(`${q} ${t}`);
        augmented.push(candidate);
      }
    }

    const all = [...normalized, ...augmented];
    const deduped = Array.from(new Set(all))
      .filter((t) => t.toLowerCase() !== query.toLowerCase())
      .slice(0, 15);

    return NextResponse.json({ success: true, terms: deduped });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal error' },
      { status: 500 }
    );
  }
}
