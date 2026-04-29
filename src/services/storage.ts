import fs from 'fs/promises';
import path from "path";
import os from "os";
import { StoredCredentials, Tokens } from '../types/index.js';

const INSIGHTA_DIR = path.join(os.homedir(), '.insighta');
const CREDENTIALS_FILE = path.join(INSIGHTA_DIR, 'credentials.json');

// Access token expires in 3 minutes per TRD
const ACCESS_TOKEN_TTL_MS = 3 * 60 * 1000;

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
        // Still considered logged in if we have a refresh token, even if access token expired
        return true;
    }

    /**
     * Returns a valid access token.
     * If the current access token is expired, attempts to refresh using the refresh token.
     * If refresh also fails (expired or missing), returns null so the caller can prompt re-login.
     *
     * @param refreshFn  A function that calls POST /auth/refresh on the backend
     */
    async getValidAccessToken(
        refreshFn?: (refreshToken: string) => Promise<Tokens>
    ): Promise<string | null> {
        const creds = await this.loadCredentials();
        if (!creds) return null;

        // Token still valid
        if (Date.now() < creds.expires_at) {
            return creds.access_token;
        }

        // Access token expired — try to refresh
        if (!refreshFn || !creds.refresh_token) {
            return null;
        }

        try {
            const newTokens = await refreshFn(creds.refresh_token);
            // Save updated tokens, preserving user info
            const updated: StoredCredentials = {
                ...creds,
                access_token: newTokens.access_token,
                refresh_token: newTokens.refresh_token,
                expires_at: Date.now() + ACCESS_TOKEN_TTL_MS,
            };
            await this.saveCredentials(updated);
            return updated.access_token;
        } catch {
            // Refresh token also expired or invalid — must re-login
            await this.clearCredentials();
            return null;
        }
    }
}