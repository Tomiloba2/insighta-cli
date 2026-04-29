import axios, { AxiosInstance, AxiosError } from 'axios';
import {
    Profile,
    PaginatedResponse,
    ApiError,
    CreateProfileInput,
    Tokens,
    StoredCredentials
} from '../types/index.js';
import { StorageService } from './storage.js';

const API_BASE_URL = process.env.INSIGHTA_API_URL || 'http://localhost:3000/api';

export class ApiService {
    private client: AxiosInstance;
    private storage: StorageService;

    constructor(storage: StorageService) {
        this.storage = storage;
        this.client = axios.create({
            baseURL: API_BASE_URL,
            headers: {
                'X-API-Version': '1',
                'Content-Type': 'application/json',
            },
        });
    }

    /**
     * Returns a valid access token, auto-refreshing if expired.
     * Throws a clear message if not authenticated at all or if refresh fails.
     */
    private async getAuthHeaders(): Promise<Record<string, string>> {
        const token = await this.storage.getValidAccessToken(
            (refreshToken) => this.refreshTokens(refreshToken)
        );
        if (!token) {
            throw new Error('Session expired or not authenticated. Please run: insighta login');
        }
        return { Authorization: `Bearer ${token}` };
    }

    private async handleRequest<T>(requestFn: () => Promise<T>): Promise<T> {
        try {
            return await requestFn();
        } catch (error) {
            if (axios.isAxiosError(error)) {
                const axiosError = error as AxiosError<ApiError>;
                if (axiosError.response?.status === 401) {
                    // Token may have just expired between check and request — clear and prompt
                    await this.storage.clearCredentials();
                    throw new Error('Session expired. Please run: insighta login');
                }
                if (axiosError.response?.status === 403) {
                    throw new Error('Access denied. You do not have permission for this action.');
                }
                throw new Error(axiosError.response?.data?.message || axiosError.message);
            }
            throw error;
        }
    }

    async refreshTokens(refreshToken: string): Promise<Tokens> {
        const response = await this.client.post<{ access_token: string; refresh_token: string; status: string }>(
            '/auth/refresh',
            { refresh_token: refreshToken }
        );
        return {
            access_token: response.data.access_token,
            refresh_token: response.data.refresh_token,
        };
    }

    async getCurrentUser(): Promise<StoredCredentials['user']> {
        const headers = await this.getAuthHeaders();
        return this.handleRequest(async () => {
            const response = await this.client.get('/auth/me', { headers });
            return response.data.data ?? response.data;
        });
    }

    async listProfiles(params: {
        page?: number;
        limit?: number;
        gender?: string;
        country?: string;
        age_group?: string;
        min_age?: number;
        max_age?: number;
        sort_by?: string;
        order?: 'asc' | 'desc';
    }): Promise<PaginatedResponse> {
        const headers = await this.getAuthHeaders();
        return this.handleRequest(async () => {
            const response = await this.client.get('/profiles', { headers, params });
            return response.data;
        });
    }

    async getProfile(id: string): Promise<Profile> {
        const headers = await this.getAuthHeaders();
        return this.handleRequest(async () => {
            const response = await this.client.get(`/profiles/${id}`, { headers });
            // Backend wraps single profile in { status, data: {...} }
            return response.data.data ?? response.data;
        });
    }

    async searchProfiles(query: string, params?: {
        page?: number;
        limit?: number;
    }): Promise<PaginatedResponse> {
        const headers = await this.getAuthHeaders();
        return this.handleRequest(async () => {
            const response = await this.client.get('/profiles/search', {
                headers,
                params: { q: query, ...params },
            });
            return response.data;
        });
    }

    async createProfile(data: CreateProfileInput): Promise<Profile> {
        const headers = await this.getAuthHeaders();
        return this.handleRequest(async () => {
            const response = await this.client.post('/profiles', data, { headers });
            return response.data.data ?? response.data;
        });
    }

    async exportProfiles(params: Record<string, string | number | undefined>): Promise<Buffer> {
        const headers = await this.getAuthHeaders();
        return this.handleRequest(async () => {
            const response = await this.client.get('/profiles/export', {
                headers,
                params,
                responseType: 'arraybuffer',
            });
            return Buffer.from(response.data);
        });
    }

    async logoutOnServer(): Promise<void> {
        try {
            const headers = await this.getAuthHeaders();
            await this.client.post('/auth/logout', {}, { headers });
        } catch {
            // Ignore server-side logout errors
        }
    }
}