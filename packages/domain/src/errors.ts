/** A business rule was broken. The message is plain language for the user; the API returns it as HTTP 400. */
export class DomainError extends Error {
  readonly isDomainError = true;
  constructor(message: string, readonly fieldErrors?: Record<string, string>) {
    super(message);
    this.name = 'DomainError';
  }
}
