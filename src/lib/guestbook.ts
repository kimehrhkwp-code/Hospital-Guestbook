import { Timestamp } from 'firebase/firestore';

// Synchronized with firebase-blueprint.json and firestore.rules
export const GUESTBOOK_COLLECTION = 'guestbook';
export const AUTHOR_NAME_MAX_LENGTH = 30;
export const MESSAGE_MAX_LENGTH = 200;
export const DEFAULT_PAGE_SIZE = 30;
export const LOAD_MORE_PAGE_SIZE = 20;

export interface GuestbookEntry {
  id: string;
  name: string;
  message: string;
  createdAt: Date | null;
}

export interface GuestbookValidationResult {
  valid: boolean;
  errorMessage: string | null;
  trimmedName: string;
  trimmedMessage: string;
}

export function validateGuestbookInput(
  authorName: string,
  message: string,
): GuestbookValidationResult {
  const trimmedName = authorName.trim();
  const trimmedMessage = message.trim();

  if (!trimmedName && !trimmedMessage) {
    return {
      valid: false,
      errorMessage: '작성자 이름과 한 줄 메시지를 모두 입력해 주세요.',
      trimmedName,
      trimmedMessage,
    };
  }

  if (!trimmedName) {
    return {
      valid: false,
      errorMessage: '작성자 이름을 입력해 주세요.',
      trimmedName,
      trimmedMessage,
    };
  }

  if (!trimmedMessage) {
    return {
      valid: false,
      errorMessage: '한 줄 메시지를 입력해 주세요.',
      trimmedName,
      trimmedMessage,
    };
  }

  if (trimmedName.length > AUTHOR_NAME_MAX_LENGTH) {
    return {
      valid: false,
      errorMessage: `작성자 이름은 ${AUTHOR_NAME_MAX_LENGTH}자 이하로 입력해 주세요.`,
      trimmedName,
      trimmedMessage,
    };
  }

  if (trimmedMessage.length > MESSAGE_MAX_LENGTH) {
    return {
      valid: false,
      errorMessage: `한 줄 메시지는 ${MESSAGE_MAX_LENGTH}자 이하로 입력해 주세요.`,
      trimmedName,
      trimmedMessage,
    };
  }

  return {
    valid: true,
    errorMessage: null,
    trimmedName,
    trimmedMessage,
  };
}

export function toDateValue(value: unknown): Date | null {
  if (value instanceof Timestamp) {
    return value.toDate();
  }
  if (value instanceof Date) {
    return value;
  }
  if (typeof value === 'string' || typeof value === 'number') {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed;
    }
  }
  return null;
}

function padTwoDigits(num: number): string {
  return String(num).padStart(2, '0');
}

export function formatGuestbookTimestamp(date: Date | null): string {
  if (!date || Number.isNaN(date.getTime())) {
    const now = new Date();
    return `${now.getFullYear()}-${padTwoDigits(now.getMonth() + 1)}-${padTwoDigits(now.getDate())} ${padTwoDigits(now.getHours())}:${padTwoDigits(now.getMinutes())}`;
  }
  const year = date.getFullYear();
  const month = padTwoDigits(date.getMonth() + 1);
  const day = padTwoDigits(date.getDate());
  const hours = padTwoDigits(date.getHours());
  const minutes = padTwoDigits(date.getMinutes());
  return `${year}-${month}-${day} ${hours}:${minutes}`;
}
