import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { OrchestrationSession } from '../src/types/aivora.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, 'data');
const STORE_FILE = path.join(DATA_DIR, 'sessions.json');

export class SessionStore {
  private cache = new Map<string, OrchestrationSession>();

  constructor() {
    this.loadFromDisk();
  }

  private loadFromDisk(): void {
    try {
      if (!fs.existsSync(STORE_FILE)) return;
      const raw = fs.readFileSync(STORE_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as OrchestrationSession[];
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (item && item.sessionId) {
            this.cache.set(item.sessionId, item);
          }
        }
      }
    } catch (err) {
      console.warn('Could not load persisted sessions:', err);
    }
  }

  private persistToDisk(): void {
    try {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      const list = Array.from(this.cache.values())
        .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''))
        .slice(0, 50);
      fs.writeFileSync(STORE_FILE, JSON.stringify(list, null, 2), 'utf-8');
    } catch (err) {
      console.warn('Could not persist sessions:', err);
    }
  }

  get(sessionId: string): OrchestrationSession | undefined {
    return this.cache.get(sessionId);
  }

  set(session: OrchestrationSession): void {
    session.updatedAt = new Date().toISOString();
    this.cache.set(session.sessionId, session);
    this.persistToDisk();
  }

  listSummaries(): Array<{
    sessionId: string;
    eventName: string;
    category: string;
    date: string;
    location: string;
    attendees: number;
    budget: number;
    status: OrchestrationSession['status'];
    updatedAt: string;
  }> {
    return Array.from(this.cache.values())
      .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''))
      .map((s) => ({
        sessionId: s.sessionId,
        eventName: s.input.eventName,
        category: s.input.category,
        date: s.input.date,
        location: s.input.location,
        attendees: s.input.attendees,
        budget: s.input.budget,
        status: s.status,
        updatedAt: s.updatedAt,
      }));
  }
}
