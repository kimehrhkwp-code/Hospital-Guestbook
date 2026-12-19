import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Send } from 'lucide-react';
import {
  AUTHOR_NAME_MAX_LENGTH,
  MESSAGE_MAX_LENGTH,
  validateGuestbookInput,
} from '../lib/guestbook';

interface GuestbookFormProps {
  nameInputRef: React.RefObject<HTMLInputElement | null>;
  onSubmit: (authorName: string, message: string) => Promise<void>;
}

export function GuestbookForm({ nameInputRef, onSubmit }: GuestbookFormProps) {
  const [authorName, setAuthorName] = useState('');
  const [message, setMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!successMessage) return;
    const timer = window.setTimeout(() => {
      setSuccessMessage(null);
    }, 3200);
    return () => window.clearTimeout(timer);
  }, [successMessage]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSuccessMessage(null);

    const validation = validateGuestbookInput(authorName, message);
    if (!validation.valid) {
      setErrorMessage(validation.errorMessage);
      if (!validation.trimmedName) {
        nameInputRef.current?.focus();
      }
      return;
    }

    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      await onSubmit(validation.trimmedName, validation.trimmedMessage);
      setAuthorName('');
      setMessage('');
      setSuccessMessage('소중한 방명록이 등록되었습니다.');
    } catch {
      setErrorMessage('등록 중 문제가 발생했습니다. 잠시 후 다시 시도해 주세요.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleMessageKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.currentTarget.form?.requestSubmit();
    }
  };

  return (
    <section
      id="write-section"
      aria-labelledby="write-heading"
      className="bg-white border border-[#E2E8E5] rounded-2xl p-6 sm:p-7"
    >
      <div className="pb-4 border-b border-[#EDF1EF]">
        <h2
          id="write-heading"
          className="text-[17px] font-semibold text-[#192421] tracking-tight"
        >
          방명록 남기기
        </h2>
        <p className="mt-1 text-[13px] text-[#5A6B66]">
          로그인 없이 누구나 간편하게 작성할 수 있습니다.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-5">
        <div>
          <label
            htmlFor="author-name"
            className="block text-[13px] font-medium text-[#2A3935] mb-1.5"
          >
            작성자 이름
          </label>
          <input
            ref={nameInputRef}
            id="author-name"
            name="authorName"
            type="text"
            value={authorName}
            maxLength={AUTHOR_NAME_MAX_LENGTH}
            onChange={(e) => {
              setAuthorName(e.target.value);
              if (errorMessage) setErrorMessage(null);
              if (successMessage) setSuccessMessage(null);
            }}
            placeholder="이름 또는 닉네임을 입력해 주세요"
            autoComplete="name"
            disabled={isSubmitting}
            className="w-full min-h-[44px] px-3.5 py-2.5 text-[15px] text-[#192421] placeholder:text-[#8E9E99] bg-[#FAFBFB] border border-[#D7DFDC] rounded-xl transition-colors focus:outline-none focus:bg-white focus:border-[#1E6B62] focus:ring-2 focus:ring-[#1E6B62]/15 disabled:opacity-60"
          />
        </div>

        <div>
          <div className="flex items-baseline justify-between mb-1.5">
            <label
              htmlFor="guestbook-message"
              className="text-[13px] font-medium text-[#2A3935]"
            >
              한 줄 메시지
            </label>
            <span className="font-time-mono text-[12px] text-[#71827D]">
              {message.length} / {MESSAGE_MAX_LENGTH}
            </span>
          </div>
          <textarea
            id="guestbook-message"
            name="message"
            rows={3}
            value={message}
            maxLength={MESSAGE_MAX_LENGTH}
            onChange={(e) => {
              setMessage(e.target.value);
              if (errorMessage) setErrorMessage(null);
              if (successMessage) setSuccessMessage(null);
            }}
            onKeyDown={handleMessageKeyDown}
            placeholder="의료진에게 전하는 감사 인사나 따뜻한 한 줄을 남겨주세요"
            disabled={isSubmitting}
            className="w-full px-3.5 py-3 text-[15px] leading-relaxed text-[#192421] placeholder:text-[#8E9E99] bg-[#FAFBFB] border border-[#D7DFDC] rounded-xl resize-none transition-colors focus:outline-none focus:bg-white focus:border-[#1E6B62] focus:ring-2 focus:ring-[#1E6B62]/15 disabled:opacity-60"
          />
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="flex items-start gap-2.5 px-3.5 py-3 rounded-xl bg-[#FDF4F3] border border-[#F2D5D2] text-[13px] text-[#9F2D20]"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-start gap-2.5 px-3.5 py-3 rounded-xl bg-[#F0F7F5] border border-[#CDE3DE] text-[13px] text-[#175750]"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{successMessage}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#1E6B62] text-white text-[15px] font-medium hover:bg-[#16544D] active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E6B62]/40 focus-visible:ring-offset-2 whitespace-nowrap"
        >
          <Send className="w-4 h-4" aria-hidden="true" />
          <span>{isSubmitting ? '등록 중...' : '등록하기'}</span>
        </button>
      </form>
    </section>
  );
}
