export interface User {
    id: string;
    github_id: string;
    username: string;
    email: string;
    avatar_url: string;
    role: 'admin' | 'analyst';
    is_active: boolean;
    last_login_at: string;
    created_at: string;
}

export interface Tokens {
    access_token: string;
    refresh_token: string;
}

export interface StoredCredentials {
    access_token: string;
    refresh_token: string;
    user: User;
    expires_at: number; // Unix timestamp
}

export interface Profile {
    id: string;
    name: string;
    gender: string | null;
    gender_probability: number | null;
    age: number | null;
    age_group: string | null;
    country_id: string | null;
    country_name: string | null;
    country_probability: number | null;
    created_at: string;
}

export interface PaginatedResponse {
    status: string;
    page: number;
    limit: number;
    total: number;
    total_pages: number;
    links: {
        self: string;
        next: string | null;
        prev: string | null;
    };
    data: Profile[];
}

export interface ApiError {
    status: 'error';
    message: string;
}

export interface CreateProfileInput {
    name: string;
    gender?: string;
    age?: number;
    country_id?: string;
}