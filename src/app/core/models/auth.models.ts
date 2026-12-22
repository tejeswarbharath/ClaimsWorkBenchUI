export type UserRole = 'ADMIN' | 'CONTRIBUTOR';

export interface LoginRequest {
  email: string;
  password: string;
}

export interface UserProfileDto {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  roleDisplayName: string;
  avatarUrl: string | null;
}

export interface LoginResponse {
  accessToken: string;
  tokenType: string;
  expiresInSeconds: number;
  user: UserProfileDto;
}

export interface StoredAuthSession {
  accessToken: string;
  expiresAtEpochMs: number;
  user: UserProfileDto;
}
