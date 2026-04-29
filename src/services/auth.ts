import http from 'http';
import url from 'url';
import open from 'open';
import crypto from 'crypto';
import axios from 'axios';
import { ApiService } from './api.js';
import { StorageService } from './storage.js';
import { StoredCredentials } from '../types/index.js';

const BACKEND_URL = process.env.INSIGHTA_BACKEND_URL || 'http://localhost:3000';
const ACCESS_TOKEN_TTL_MS = 3 * 60 * 1000;

export class AuthService {
    private apiService: ApiService;
    private storage: StorageService;

    constructor(apiService: ApiService, storage: StorageService) {
        this.apiService = apiService;
        this.storage = storage;
    }

    private generateState(): string {
        return crypto.randomBytes(32).toString('hex');
    }

    private generateCodeVerifier(): string {
        return crypto.randomBytes(32).toString('base64url');
    }

    private generateCodeChallenge(verifier: string): string {
        return crypto.createHash('sha256').update(verifier).digest('base64url');
    }

    async login(): Promise<void> {
        const state = this.generateState();
        const codeVerifier = this.generateCodeVerifier();
        const codeChallenge = this.generateCodeChallenge(codeVerifier);
        const tempData = { state, codeVerifier };

        const server = http.createServer();
        const port = 3001;
        const redirectUri = `http://localhost:${port}/callback`;

        // Build the GitHub OAuth URL via backend
        const authUrl = new URL(`${BACKEND_URL}/auth/github`);
        authUrl.searchParams.set('state', state);
        authUrl.searchParams.set('code_challenge', codeChallenge);
        authUrl.searchParams.set('redirect_uri', redirectUri);

        return new Promise((resolve, reject) => {
            server.listen(port, () => {
                console.log('\nOpening browser for GitHub authentication...');
                open(authUrl.toString());
            });

            server.on('request', async (req, res) => {
                const parsedUrl = url.parse(req.url || '', true);

                if (parsedUrl.pathname !== '/callback') return;

                const { code, state: returnedState, error } = parsedUrl.query;

                if (error) {
                    res.writeHead(400, { 'Content-Type': 'text/html' });
                    res.end(`<h1>Authentication Failed</h1><p>${error}</p>`);
                    server.close();
                    reject(new Error(`GitHub OAuth error: ${error}`));
                    return;
                }

                if (returnedState !== tempData.state) {
                    res.writeHead(400, { 'Content-Type': 'text/html' });
                    res.end('<h1>Authentication Failed</h1><p>State mismatch.</p>');
                    server.close();
                    reject(new Error('State mismatch'));
                    return;
                }

                if (!code || typeof code !== 'string') {
                    res.writeHead(400, { 'Content-Type': 'text/html' });
                    res.end('<h1>Authentication Failed</h1><p>No authorization code received.</p>');
                    server.close();
                    reject(new Error('No code received'));
                    return;
                }

                try {
                    // Exchange code + code_verifier with backend (PKCE flow)
                    const tokenResponse = await axios.post<{
                        access_token: string;
                        refresh_token: string;
                    }>(`${BACKEND_URL}/auth/github/callback`, {
                        code,
                        code_verifier: tempData.codeVerifier,
                        redirect_uri: redirectUri,
                    });

                    const { access_token, refresh_token } = tokenResponse.data;

                    // Fetch user info — /auth/me is at the backend root (not under /api)
                    const userInfoResponse = await axios.get(`${BACKEND_URL}/auth/me`, {
                        headers: { Authorization: `Bearer ${access_token}` },
                    });

                    const user = userInfoResponse.data.data ?? userInfoResponse.data;

                    const credentials: StoredCredentials = {
                        access_token,
                        refresh_token,
                        user,
                        expires_at: Date.now() + ACCESS_TOKEN_TTL_MS,
                    };

                    await this.storage.saveCredentials(credentials);

                    res.writeHead(200, { 'Content-Type': 'text/html' });
                    res.end(
                        '<h1>Authentication Successful!</h1>' +
                        '<p>You can close this window and return to the CLI.</p>'
                    );

                    console.log(`\n✅ Logged in as @${user.username}`);
                    server.close();
                    resolve();
                } catch (err) {
                    const message = err instanceof Error ? err.message : 'Unknown error';
                    res.writeHead(500, { 'Content-Type': 'text/html' });
                    res.end(`<h1>Authentication Failed</h1><p>${message}</p>`);
                    server.close();
                    reject(err);
                }
            });

            server.on('error', (err) => {
                reject(new Error(`Failed to start callback server: ${err.message}`));
            });

            setTimeout(() => {
                server.close();
                reject(new Error('Authentication timed out. Please try again.'));
            }, 5 * 60 * 1000);
        });
    }

    async logout(): Promise<void> {
        await this.apiService.logoutOnServer();
        await this.storage.clearCredentials();
        console.log('✅ Logged out successfully');
    }

    async whoami(): Promise<void> {
        const creds = await this.storage.loadCredentials();
        if (!creds) {
            console.log('Not logged in. Run: insighta login');
            return;
        }
        console.log(`Logged in as: @${creds.user.username}`);
        console.log(`Role:         ${creds.user.role}`);
        console.log(`Email:        ${creds.user.email}`);
        console.log(`Status:       ${creds.user.is_active ? 'Active' : 'Inactive'}`);
    }
}
