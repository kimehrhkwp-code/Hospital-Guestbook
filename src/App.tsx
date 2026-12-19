import { useCallback, useEffect, useRef, useState } from 'react';
import {
  addDoc,
  collection,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  startAfter,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import { AlertCircle, MessageSquareHeart, RefreshCw } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GuestbookCard } from './components/GuestbookCard';
import { GuestbookForm } from './components/GuestbookForm';
import { db, handleFirestoreError, OperationType } from './lib/firebase';
import {
  DEFAULT_PAGE_SIZE,
  GUESTBOOK_COLLECTION,
  LOAD_MORE_PAGE_SIZE,
  toDateValue,
  type GuestbookEntry,
} from './lib/guestbook';

function mapSnapshotDoc(docSnap: QueryDocumentSnapshot): GuestbookEntry {
  const data = docSnap.data({ serverTimestamps: 'estimate' });
  return {
    id: docSnap.id,
    name: typeof data.name === 'string' ? data.name : '방문자',
    message: typeof data.message === 'string' ? data.message : '',
    createdAt: toDateValue(data.createdAt),
  };
}

function HospitalCrossMark() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="shrink-0 text-[#1E6B62]"
    >
      <rect x="2" y="2" width="20" height="20" rx="6" fill="currentColor" fillOpacity="0.1" />
      <path
        d="M12 7V17M7 12H17"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function GuestbookApp() {
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const lastLiveDocRef = useRef<QueryDocumentSnapshot | null>(null);
  const lastOlderDocRef = useRef<QueryDocumentSnapshot | null>(null);

  const [liveEntries, setLiveEntries] = useState<GuestbookEntry[]>([]);
  const [olderEntries, setOlderEntries] = useState<GuestbookEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [retryToken, setRetryToken] = useState(0);

  useEffect(() => {
    setIsLoading(true);
    setLoadError(null);

    const liveQuery = query(
      collection(db, GUESTBOOK_COLLECTION),
      orderBy('createdAt', 'desc'),
      limit(DEFAULT_PAGE_SIZE),
    );

    const unsubscribe = onSnapshot(
      liveQuery,
      (snapshot) => {
        const docs = snapshot.docs;
        const mapped = docs.map(mapSnapshotDoc);
        setLiveEntries(mapped);
        lastLiveDocRef.current = docs.length > 0 ? docs[docs.length - 1] : null;
        if (!lastOlderDocRef.current) {
          setHasMore(docs.length === DEFAULT_PAGE_SIZE);
        }
        setIsLoading(false);
        setLoadError(null);
      },
      (error) => {
        console.error('Guestbook listener error:', error);
        setIsLoading(false);
        setLoadError('방명록 목록을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.');
        try {
          handleFirestoreError(error, OperationType.LIST, GUESTBOOK_COLLECTION);
        } catch {
          // Structured error logged for diagnostics; UI shows friendly Korean message above.
        }
      },
    );

    return unsubscribe;
  }, [retryToken]);

  const handleCreateEntry = useCallback(async (name: string, message: string) => {
    try {
      await addDoc(collection(db, GUESTBOOK_COLLECTION), {
        name,
        message,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, GUESTBOOK_COLLECTION);
    }
  }, []);

  const handleLoadMore = useCallback(async () => {
    const cursor = lastOlderDocRef.current ?? lastLiveDocRef.current;
    if (!cursor || isLoadingMore) return;

    setIsLoadingMore(true);
    try {
      const olderQuery = query(
        collection(db, GUESTBOOK_COLLECTION),
        orderBy('createdAt', 'desc'),
        startAfter(cursor),
        limit(LOAD_MORE_PAGE_SIZE),
      );
      const snapshot = await getDocs(olderQuery);
      const docs = snapshot.docs;
      const mapped = docs.map(mapSnapshotDoc);
      setOlderEntries((prev) => {
        const existingIds = new Set(prev.map((item) => item.id));
        const uniqueNext = mapped.filter((item) => !existingIds.has(item.id));
        return [...prev, ...uniqueNext];
      });
      if (docs.length > 0) {
        lastOlderDocRef.current = docs[docs.length - 1];
      }
      setHasMore(docs.length === LOAD_MORE_PAGE_SIZE);
    } catch (error) {
      setLoadError('이전 방명록을 불러오는 중 오류가 발생했습니다.');
      try {
        handleFirestoreError(error, OperationType.LIST, GUESTBOOK_COLLECTION);
      } catch {
        // Logged above; UI remains responsive.
      }
    } finally {
      setIsLoadingMore(false);
    }
  }, [isLoadingMore]);

  const handleFocusForm = () => {
    const target = document.getElementById('write-section');
    target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    window.setTimeout(() => {
      nameInputRef.current?.focus();
    }, 180);
  };

  // Deduplicate live entries and cursor-fetched older entries while preserving newest-first order
  const liveIds = new Set(liveEntries.map((item) => item.id));
  const combinedEntries = [
    ...liveEntries,
    ...olderEntries.filter((item) => !liveIds.has(item.id)),
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8F7] text-[#192421]">
      <header className="bg-white/90 backdrop-blur-sm border-b border-[#E5EBE8]">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="inline-flex items-center gap-2.5 text-[16px] font-semibold tracking-tight text-[#192421] whitespace-nowrap shrink-0"
          >
            <HospitalCrossMark />
            <span>병원 방명록</span>
          </a>

          <button
            type="button"
            onClick={handleFocusForm}
            className="px-4 py-2 min-h-[40px] rounded-xl text-[13px] font-medium text-[#1E6B62] bg-[#EDF5F3] hover:bg-[#E1EEEB] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E6B62]/35"
          >
            글 남기기
          </button>
        </div>
      </header>

      <main id="top" className="flex-1 w-full max-w-6xl mx-auto px-5 sm:px-8 py-10 sm:py-14">
        <div className="max-w-2xl mb-10 sm:mb-12">
          <h1 className="font-display-serif text-[clamp(1.85rem,3.6vw,2.6rem)] font-semibold tracking-tight text-[#192421] leading-[1.2] text-balance">
            한 줄 방명록
          </h1>
          <p className="mt-3.5 text-[15px] sm:text-[16px] leading-[1.65] text-[#52635E]">
            병원을 방문해 주신 모든 분께 감사드립니다. 의료진을 향한 감사 인사나
            함께 회복을 응원하는 따뜻한 한 줄을 자유롭게 남겨주세요.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          <aside className="lg:col-span-4 lg:sticky lg:top-8">
            <GuestbookForm
              nameInputRef={nameInputRef}
              onSubmit={handleCreateEntry}
            />
          </aside>

          <section
            aria-labelledby="entries-heading"
            className="lg:col-span-8 min-w-0"
          >
            <div className="flex items-baseline justify-between gap-4 pb-4 mb-5 border-b border-[#E2E8E5]">
              <h2
                id="entries-heading"
                className="text-[17px] font-semibold text-[#192421] tracking-tight"
              >
                남겨주신 말씀
              </h2>
              <span className="text-[13px] text-[#5A6B66] font-time-mono">
                {hasMore ? `${combinedEntries.length}+건` : `총 ${combinedEntries.length}건`}
              </span>
            </div>

            {loadError && (
              <div
                role="alert"
                className="mb-5 flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 rounded-xl bg-[#FDF4F3] border border-[#F2D5D2] text-[14px] text-[#9F2D20]"
              >
                <div className="flex items-center gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{loadError}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setRetryToken((prev) => prev + 1)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#EBC5C1] text-[13px] font-medium text-[#8C261A] hover:bg-[#FCF8F8] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>다시 시도</span>
                </button>
              </div>
            )}

            {isLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4" aria-label="방명록 불러오는 중">
                {[0, 1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="bg-white border border-[#E2E8E5] rounded-2xl p-6 space-y-4 animate-pulse"
                  >
                    <div className="h-4 bg-[#EDF1EF] rounded w-4/5" />
                    <div className="h-4 bg-[#EDF1EF] rounded w-3/5" />
                    <div className="pt-4 border-t border-[#F1F4F2] flex justify-between">
                      <div className="h-3.5 bg-[#EDF1EF] rounded w-16" />
                      <div className="h-3.5 bg-[#EDF1EF] rounded w-28" />
                    </div>
                  </div>
                ))}
              </div>
            ) : combinedEntries.length === 0 ? (
              <div className="bg-white border border-[#E2E8E5] rounded-2xl px-6 py-16 text-center">
                <MessageSquareHeart
                  className="w-8 h-8 mx-auto text-[#8BA39D]"
                  strokeWidth={1.6}
                  aria-hidden="true"
                />
                <p className="mt-4 text-[15px] font-medium text-[#2A3935]">
                  아직 등록된 방명록이 없습니다
                </p>
                <p className="mt-1.5 text-[14px] text-[#647570]">
                  첫 번째 따뜻한 한 줄을 남겨주세요.
                </p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {combinedEntries.map((entry) => (
                    <GuestbookCard key={entry.id} entry={entry} />
                  ))}
                </div>

                {hasMore && (
                  <div className="mt-7 text-center">
                    <button
                      type="button"
                      onClick={handleLoadMore}
                      disabled={isLoadingMore}
                      className="inline-flex items-center justify-center min-h-[44px] px-6 py-2.5 rounded-xl bg-white border border-[#D7DFDC] text-[14px] font-medium text-[#2A3935] hover:bg-[#F1F5F3] transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed whitespace-nowrap"
                    >
                      {isLoadingMore ? '불러오는 중...' : '이전 방명록 더 보기'}
                    </button>
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      </main>

      <footer className="border-t border-[#E5EBE8] bg-white">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-[13px] text-[#647570]">
          <span>병원 방명록</span>
          <span>따뜻한 말 한마디가 큰 위로와 힘이 됩니다.</span>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <GuestbookApp />
    </ErrorBoundary>
  );
}
