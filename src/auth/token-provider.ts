export type TokenProfile = {
  uid: string;
  email: string | null;
  displayName: string | null;
};

export type TokenProvider = {
  getIdToken(): Promise<string>;
  getUid(): Promise<string>;
  getProfile(): Promise<TokenProfile | null>;
  clearCache(): void;
};

export class AuthRequiredError extends Error {
  constructor(message = 'Not authenticated. Connect with OAuth.') {
    super(message);
    this.name = 'AuthRequiredError';
  }
}
