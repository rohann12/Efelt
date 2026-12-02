/** Throw from anywhere; the global error handler turns it into a JSON response. */
export default class HttpError extends Error {
  constructor(
    public statusCode: number,
    message: string,
  ) {
    super(message);
    this.name = "HttpError";
  }

  static badRequest(message: string) {
    return new HttpError(400, message);
  }
  static unauthorized(message = "Please log in to continue") {
    return new HttpError(401, message);
  }
  static forbidden(message = "You do not have access to this") {
    return new HttpError(403, message);
  }
  static notFound(message = "Not found") {
    return new HttpError(404, message);
  }
  static conflict(message: string) {
    return new HttpError(409, message);
  }
  static tooMany(message: string) {
    return new HttpError(429, message);
  }
}
