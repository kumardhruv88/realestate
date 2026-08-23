/**
 * Local conversation storage for eval pipeline.
 * Saves to localStorage + syncs to backend.
 * Used for: like/dislike ratings, response quality eval,
 * self-improvement loop via Groq analysis.
 */

const STORE_KEY = 'elena_conversations';
const RATINGS_KEY = 'elena_ratings';

export interface StoredConversation {
  sessionId:   string;
  messages:    { role: string; content: string }[];
  outcome:     string;
  summary:     string;
  ratings:     Record<string, 'up' | 'down'>;
  intentScore: number;
  timestamp:   string;
  evalScore?:  number;     // filled by eval pipeline
  improvements?: string[]; // filled by eval pipeline
}

export interface ConversationRating {
  sessionId:  string;
  messageId:  string;
  rating:     'up' | 'down';
  timestamp:  string;
}

class ConversationStore {
  
  saveConversation(conv: StoredConversation): void {
    try {
      const existing = this.getAllConversations();
      existing.unshift(conv);
      // Keep last 50 conversations
      localStorage.setItem(STORE_KEY, JSON.stringify(existing.slice(0, 50)));
    } catch (e) { console.error('[Store] save failed:', e); }
  }

  getAllConversations(): StoredConversation[] {
    try {
      return JSON.parse(localStorage.getItem(STORE_KEY) ?? '[]');
    } catch { return []; }
  }

  getConversation(sessionId: string): StoredConversation | null {
    return this.getAllConversations().find(c => c.sessionId === sessionId) ?? null;
  }

  addRating(sessionId: string, messageId: string, rating: 'up' | 'down'): void {
    try {
      const ratings: ConversationRating[] = JSON.parse(
        localStorage.getItem(RATINGS_KEY) ?? '[]'
      );
      ratings.push({ sessionId, messageId, rating, timestamp: new Date().toISOString() });
      localStorage.setItem(RATINGS_KEY, JSON.stringify(ratings.slice(0, 500)));
    } catch (e) { console.error('[Store] rating save failed:', e); }
  }

  getRatings(): ConversationRating[] {
    try {
      return JSON.parse(localStorage.getItem(RATINGS_KEY) ?? '[]');
    } catch { return []; }
  }

  getDownratedPatterns(): { content: string; count: number }[] {
    const ratings = this.getRatings().filter(r => r.rating === 'down');
    const convs   = this.getAllConversations();
    const patterns: Record<string, number> = {};

    for (const rating of ratings) {
      const conv = convs.find(c => c.sessionId === rating.sessionId);
      const msg  = conv?.messages.find((_, i) => 
        `${conv.sessionId}_${i}` === rating.messageId
      );
      if (msg?.content) {
        const key = msg.content.slice(0, 60);
        patterns[key] = (patterns[key] ?? 0) + 1;
      }
    }

    return Object.entries(patterns)
      .map(([content, count]) => ({ content, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
  }

  getStats() {
    const convs   = this.getAllConversations();
    const ratings = this.getRatings();
    const ups     = ratings.filter(r => r.rating === 'up').length;
    const downs   = ratings.filter(r => r.rating === 'down').length;
    
    return {
      totalConversations: convs.length,
      outcomes: {
        appointment_booked: convs.filter(c => c.outcome === 'appointment_booked').length,
        interested:         convs.filter(c => c.outcome === 'interested').length,
        not_interested:     convs.filter(c => c.outcome === 'not_interested').length,
      },
      avgIntentScore: convs.length 
        ? Math.round(convs.reduce((s, c) => s + c.intentScore, 0) / convs.length)
        : 0,
      thumbsUp:   ups,
      thumbsDown: downs,
      satisfaction: ups + downs > 0 
        ? Math.round(ups / (ups + downs) * 100) 
        : 0,
    };
  }
}

export const conversationStore = new ConversationStore();
