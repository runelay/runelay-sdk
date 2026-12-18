import type { ApiError } from "./types.js";
import { fieldOf } from "./utils.js";

export class RunelayError extends Error {
  readonly code: string;
  readonly status: number;
  readonly details: unknown;

  constructor({ code, status, message, details }: ApiError) {
    super(message);
    this.name = "RunelayError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

export class ApprovalRequiredError extends RunelayError {
  readonly approvalId: string | null;

  constructor(error: ApiError) {
    super(error);
    this.name = "ApprovalRequiredError";
    const approvalId = fieldOf(error.details, "approvalId");
    this.approvalId = typeof approvalId === "string" ? approvalId : null;
  }
}

export class RunelayValidationError extends RunelayError {
  readonly field: string;

  constructor(field: string, message: string) {
    super({ code: "INVALID_INPUT", status: 0, message, details: { field } });
    this.name = "RunelayValidationError";
    this.field = field;
  }
}

export const toError = (error: ApiError): RunelayError => {
  if (error.code === "APPROVAL_REQUIRED") return new ApprovalRequiredError(error);
  return new RunelayError(error);
};
