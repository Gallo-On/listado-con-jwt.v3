import z from 'zod';
import type { LoginCommand } from '~/lib/login/request-types';
import { zod_string } from '~/lib/shared/types';
import { apiClient } from '../api/client';

export const LegacyAuthResponseSchema = z.object({
  access_token: zod_string,
  authData: z.record(zod_string, z.any()),
  expires_in: z.number(),
});
export type LegacyAuthResponse = z.infer<typeof LegacyAuthResponseSchema>;

export const AuthResponseSchema = z
  .object({
    access_token: zod_string,
  })
  .passthrough();
export type AuthResponse = z.infer<typeof AuthResponseSchema>;

export async function performLogin(
  formData: Record<string, any>
): Promise<LegacyAuthResponse> {
  try {
    const result = await apiClient.post<LegacyAuthResponse>(
      '/auth/login',
      formData
    );
    return result;
  } catch (error) {
    console.error('Error login user:', error);
    throw error;
  }
}

export async function performLoginWithKeycloak(
  loginCommand: LoginCommand
): Promise<AuthResponse> {
  try {
    const params = new URLSearchParams();
    params.append('grant_type', 'password');
    params.append('client_id', 'fastapi-api');
    params.append('username', loginCommand.username);
    params.append('password', loginCommand.password);
    params.append('scope', 'openid');

    const tokenUrl =
      process.env.KEYCLOAK_TOKEN_URL ??
      'http://localhost:8081/realms/cybersecurity/protocol/openid-connect/token';
    const response = await fetch(tokenUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params,
    });
    const body: unknown = await response.json();
    if (!response.ok) {
      const errorDescription =
        typeof body === 'object' &&
        body !== null &&
        'error_description' in body &&
        typeof body.error_description === 'string'
          ? body.error_description
          : 'Keycloak rechazó las credenciales.';
      throw new Error(errorDescription);
    }

    return AuthResponseSchema.parse(body);
  } catch (error) {
    console.error('Error login user:', error);
    throw error;
  }
}
