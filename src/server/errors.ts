export class AppError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    /** Diagnostic detail for logs; never sent to clients. */
    public detail?: string,
  ) {
    super(message);
  }
}
