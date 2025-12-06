import { KnowledgeBaseEntry } from '@/types';

export class KnowledgeBaseService {
  private entries: Map<string, KnowledgeBaseEntry> = new Map();

  constructor() {
    this.initializeKnowledgeBase();
  }

  private initializeKnowledgeBase() {
    const defaultEntries: KnowledgeBaseEntry[] = [
      {
        id: '1',
        title: 'Account Setup Process',
        content: 'To set up your account, you need to: 1) Verify your email address, 2) Complete your profile information, 3) Set up your payment method, 4) Choose your plan preferences.',
        category: 'onboarding',
        tags: ['account', 'setup', 'verification'],
        lastUpdated: new Date(),
      },
      {
        id: '2',
        title: 'Password Requirements',
        content: 'Your password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, one number, and one special character.',
        category: 'security',
        tags: ['password', 'security', 'requirements'],
        lastUpdated: new Date(),
      },
      {
        id: '3',
        title: 'Billing Cycle Information',
        content: 'Billing cycles run from the 1st to the last day of each month. Your subscription will automatically renew unless cancelled before the end of the current billing period.',
        category: 'billing',
        tags: ['billing', 'subscription', 'renewal'],
        lastUpdated: new Date(),
      },
      {
        id: '4',
        title: 'API Access Setup',
        content: 'To access our API, generate an API key from your dashboard under Settings > API Keys. Include this key in the Authorization header of all API requests.',
        category: 'technical',
        tags: ['api', 'authentication', 'setup'],
        lastUpdated: new Date(),
      },
      {
        id: '5',
        title: 'Data Export Options',
        content: 'You can export your data in CSV, JSON, or Excel format. Go to Settings > Data Export to download your information. Exports are processed within 24 hours.',
        category: 'data',
        tags: ['export', 'data', 'backup'],
        lastUpdated: new Date(),
      }
    ];

    defaultEntries.forEach(entry => {
      this.entries.set(entry.id, entry);
    });
  }

  async searchEntries(query: string, category?: string): Promise<KnowledgeBaseEntry[]> {
    const searchTerms = query.toLowerCase().split(' ');
    const results: Array<KnowledgeBaseEntry & { relevanceScore: number }> = [];

    for (const entry of this.entries.values()) {
      if (category && entry.category !== category) {
        continue;
      }

      let score = 0;
      const searchText = `${entry.title} ${entry.content} ${entry.tags.join(' ')}`.toLowerCase();

      searchTerms.forEach(term => {
        if (entry.title.toLowerCase().includes(term)) {
          score += 3;
        }
        if (entry.content.toLowerCase().includes(term)) {
          score += 2;
        }
        if (entry.tags.some(tag => tag.toLowerCase().includes(term))) {
          score += 1;
        }
      });

      if (score > 0) {
        results.push({ ...entry, relevanceScore: score });
      }
    }

    return results
      .sort((a, b) => b.relevanceScore - a.relevanceScore)
      .slice(0, 5);
  }

  async getEntryById(id: string): Promise<KnowledgeBaseEntry | null> {
    return this.entries.get(id) || null;
  }

  async addEntry(entry: Omit<KnowledgeBaseEntry, 'id' | 'lastUpdated'>): Promise<string> {
    const id = Math.random().toString(36).substr(2, 9);
    const newEntry: KnowledgeBaseEntry = {
      ...entry,
      id,
      lastUpdated: new Date(),
    };
    
    this.entries.set(id, newEntry);
    return id;
  }

  async updateEntry(id: string, updates: Partial<KnowledgeBaseEntry>): Promise<boolean> {
    const entry = this.entries.get(id);
    if (!entry) {
      return false;
    }

    const updatedEntry = {
      ...entry,
      ...updates,
      id,
      lastUpdated: new Date(),
    };

    this.entries.set(id, updatedEntry);
    return true;
  }

  async deleteEntry(id: string): Promise<boolean> {
    return this.entries.delete(id);
  }

  async getEntriesByCategory(category: string): Promise<KnowledgeBaseEntry[]> {
    return Array.from(this.entries.values())
      .filter(entry => entry.category === category)
      .sort((a, b) => b.lastUpdated.getTime() - a.lastUpdated.getTime());
  }

  async getAllCategories(): Promise<string[]> {
    const categories = new Set<string>();
    for (const entry of this.entries.values()) {
      categories.add(entry.category);
    }
    return Array.from(categories).sort();
  }

  async getRecentEntries(limit: number = 10): Promise<KnowledgeBaseEntry[]> {
    return Array.from(this.entries.values())
      .sort((a, b) => b.lastUpdated.getTime() - a.lastUpdated.getTime())
      .slice(0, limit);
  }
}

export const knowledgeBaseService = new KnowledgeBaseService();