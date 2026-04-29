import http from 'http';
import url from 'url';
import open from 'open';
import crypto from 'crypto';
import axios from 'axios';
import { ApiService } from './api.js';
import { StorageService } from './storage.js';
import { Tokens, StoredCredentials } from '../types/index.js';

const BACKEND_URL = process.env.INSIGHTA_BACKEND_URL || 'http://localhost:3000';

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
        return crypto
            .createHash('sha256')
            .update(verifier)
            .digest('base64url');
    }

    async login(): Promise<void> {
        const state = this.generateState();
        const codeVerifier = this.generateCodeVerifier();
        const codeChallenge = this.generateCodeChallenge(codeVerifier);

        // Store state and verifier temporarily
        const tempData = { state, codeVerifier };

        // Create a temporary HTTP server to catch the callback
        const server = http.createServer();
        const port = 3001;
        const redirectUri = `http://localhost:${port}/callback`;

        // Build GitHub OAuth URL through your backend
        const authUrl = new URL(`${BACKEND_URL}/auth/github`);
        authUrl.searchParams.set('state', state);
        authUrl.searchParams.set('code_challenge', codeChallenge);
        authUrl.searchParams.set('redirect_uri', redirectUri);

        return new Promise((resolve, reject) => {
            server.listen(port, () => {
                console.log(`Opening browser for GitHub authentication...`);
                open(authUrl.toString());
            });

            server.on('request', async (req, res) => {
                const parsedUrl = url.parse(req.url || '', true);

                if (parsedUrl.pathname === '/callback') {
                    const { code, state: returnedState } = parsedUrl.query;

                    // Validate state
                    if (returnedState !== tempData.state) {
                        res.writeHead(400, { 'Content-Type': 'text/html' });
                        res.end('<h1>Authentication Failed</h1><p>State mismatch</p>');
                        reject(new Error('State mismatch'));
                        server.close();
                        return;
                    }

                    if (!code || typeof code !== 'string') {
                        res.writeHead(400, { 'Content-Type': 'text/html' });
                        res.end('<h1>Authentication Failed</h1><p>No code received</p>');
                        reject(new Error('No code received'));
                        server.close();
                        return;
                    }

                    // Exchange code for tokens via backend
                    try {
                        const response = await axios.post<Tokens>(
                            `${BACKEND_URL}/auth/github/callback`,
                            {
                                code,
                                code_verifier: tempData.codeVerifier,
                                redirect_uri: redirectUri,
                            }
                        );

                        const { access_token, refresh_token } = response.data;

                        // Get user info using the access token
                        const userInfoResponse = await axios.get(`${BACKEND_URL}/api/auth/me`, {
                            headers: { Authorization: `Bearer ${access_token}` },
                        });

                        const credentials: StoredCredentials = {
                            access_token,
                            refresh_token,
                            user: userInfoResponse.data,
                            expires_at: Date.now() + (3 * 60 * 1000), // 3 minutes from now
                        };

                        await this.storage.saveCredentials(credentials);

                        res.writeHead(200, { 'Content-Type': 'text/html' });
                        res.end('<h1>Authentication Successful!</h1><p>You can close this window and return to the CLI.</p>');

                        console.log(`\n✅ Logged in as @${credentials.user.username}`);
                        server.close();
                        resolve();
                    } catch (error) {
                        console.error('Authentication failed:', error);
                        res.writeHead(500, { 'Content-Type': 'text/html' });
                        res.end('<h1>Authentication Failed</h1><p>Please try again.</p>');
                        reject(error);
                        server.close();
                    }
                }
            });

            server.on('error', reject);

            // Timeout after 5 minutes
            setTimeout(() => {
                server.close();
                reject(new Error('Authentication timeout'));
            }, 5 * 60 * 1000);
        });
    }

    async logout(): Promise<void> {
        await this.apiService.logout();
        console.log('✅ Logged out successfully');
    }

    async whoami(): Promise<void> {
        const creds = await this.storage.loadCredentials();
        if (!creds) {
            console.log('Not logged in. Run: insighta login');
            return;
        }
        console.log(`Logged in as: @${creds.user.username}`);
        console.log(`Role: ${creds.user.role}`);
        console.log(`Email: ${creds.user.email}`);
        console.log(`Status: ${creds.user.is_active ? 'Active' : 'Inactive'}`);
    }
}