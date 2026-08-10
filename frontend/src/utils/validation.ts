import { Alert } from 'react-native';

const MAX_TITLE = 200;
const MAX_CONTENT = 10000;
const MAX_EMAIL_BODY = 50000;

export function validateTitle(text: string): string | null {
  if (!text.trim()) return 'Title is required';
  if (text.length > MAX_TITLE) return `Title too long (max ${MAX_TITLE} chars)`;
  return null;
}

export function validateContent(text: string, max: number = MAX_CONTENT): string | null {
  if (text.length > max) return `Content too long (max ${max} chars)`;
  return null;
}

export function validateEmail(email: string): string | null {
  if (!email.trim()) return 'Email is required';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Invalid email format';
  return null;
}

export function sanitizeInput(text: string): string {
  return text.replace(/[<>]/g, '').trim();
}

export function logError(context: string, error: unknown) {
  const msg = error instanceof Error ? error.message : String(error);
  console.error(`[AI Secretary] ${context}: ${msg}`);
}

export function showError(context: string, error: unknown) {
  const msg = error instanceof Error ? error.message : String(error);
  console.error(`[AI Secretary] ${context}: ${msg}`);
  Alert.alert('Error', `${context}: ${msg}`);
}
