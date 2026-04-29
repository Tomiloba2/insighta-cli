import fs from 'fs/promises';
import path from "path";
import os from "os";
import { StoredCredentials } from '../types/index.js';

const INSIGHTA_DIR = path.join(os.homedir(), '.insighta');
const CREDENTIALS_FILE = path.join(INSIGHTA_DIR, 'credentials.json');

export class StorageService {
    async ensureDir(): Promise<void> {
        try {
            await fs.access(INSIGHTA_DIR);
        } catch {
            await fs.mkdir(INSIGHTA_DIR, { recursive: true });
        }
    }

    async saveCredentials(credentials: StoredCredentials): Promise<void> {
        await this.ensureDir();
        await fs.writeFile(CREDENTIALS_FILE, JSON.stringify(credentials, null, 2));
    }

    async loadCredentials(): Promise<StoredCredentials | null> {
        try {
            const data = await fs.readFile(CREDENTIALS_FILE, 'utf-8');
            return JSON.parse(data);
        } catch {
            return null;
        }
    }

    async clearCredentials(): Promise<void> {
        try {
            await fs.unlink(CREDENTIALS_FILE);
        } catch {
            // File doesn't exist
        }
    }

    async isLoggedIn(): Promise<boolean> {
        const creds = await this.loadCredentials();
        if (!creds) return false;

        // Check if token is expired
        if (Date.now() >= creds.expires_at) {
            return false;
        }
        return true;
    }

    async getValidAccessToken(): Promise<string | null> {
        const creds = await this.loadCredentials();
        if (!creds) return null;

        if (Date.now() >= creds.expires_at) {
            return null; // Need refresh
        }
        return creds.access_token;
    }
}