// Input validation and sanitization utilities

export const sanitizeInput = (input: string): string => {
  if (!input) return '';
  // Remove potential XSS characters
  return input
    .replace(/[<>]/g, '')
    .trim()
    .substring(0, 5000); // Max length
};

export const validateTitle = (title: string): boolean => {
  return title.trim().length > 0 && title.length <= 200;
};

export const validateContent = (content: string): boolean => {
  return content.length <= 50000;
};

export const validateLanguageCode = (code: string): boolean => {
  // Must be in format xx-XX
  return /^[a-z]{2}-[A-Z]{2}$/.test(code);
};
