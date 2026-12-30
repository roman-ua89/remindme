import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

import { PageContainer } from '@/components/layout/PageContainer';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { useSetEntityMarker } from '@/features/entities/queries/use-set-entity-marker';
import type { EntityMarker } from '@/features/entities/types';
import { PlayerTip } from '@/features/onboarding/components/PlayerTip';
import { findNextFocusable } from '@/features/onboarding/utils/find-next-focusable';
import { DropsTodayChip } from '@/features/player/components/DropsTodayChip';
import { PlayerActions } from '@/features/player/components/PlayerActions';
import { PlayerBatchCompleteDialog } from '@/features/player/components/PlayerBatchCompleteDialog';
import { PlayerDepleted } from '@/features/player/components/PlayerDepleted';
import { PlayerPreview } from '@/features/player/components/PlayerPreview';
import { PlayerProgress } from '@/features/player/components/PlayerProgress';
import { PlayerTimer } from '@/features/player/components/PlayerTimer';
import { PLAYER_DAILY_GOAL_MINUTES } from '@/features/player/constants';
import { useMarkDone } from '@/features/player/queries/use-mark-done';
import { useMarkPlayerOpened } from '@/features/player/queries/use-mark-player-opened';
import { useMarkSkip } from '@/features/player/queries/use-mark-skip';
import { usePlayerBatch } from '@/features/player/queries/use-player-batch';
import type { PlayerScope } from '@/features/player/types';
import { advanceAfterAction, applyBatch, createEmptySession, getBatchProgress, isAnswerHidden, showAnswer } from '@/features/player/utils/session';
import { getLibraryStats } from '@/features/stats/api';
import type { LibraryStatsResponse } from '@/features/stats/types';
import { queryKeys } from '@/lib/query-keys';

type PlayerPageProps = {
    scope: PlayerScope;
    /** In-app path the Player was opened from; used when leaving the Player. */
    returnTo?: string;
};

// Only same-origin absolute paths; rejects protocol-relative `//host` URLs.
function isInternalPath(path: string | undefined): path is string {
    return !!path && path.startsWith('/') && !path.startsWith('//') && !path.startsWith('/player');
}

/** Typing targets: the answer shortcuts must not fire while the user writes text. */
function isEditableTarget(target: EventTarget | null): boolean {
    if (!(target instanceof HTMLElement)) {
        return false;
    }
    return target.isContentEditable || target.tagName === 'INPUT' || target.tagName === 'TEXTAREA';
}

/** An enabled button, link or button role: Space there is the browser's click, so the Player leaves it alone. */
function isInsideEnabledControl(target: EventTarget | null): boolean {
    return target instanceof Element && target.closest('button:enabled, a[href], [role="button"]') !== null;
}

export const PlayerPage = ({ scope, returnTo }: PlayerPageProps) => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const [session, setSession] = useState(createEmptySession);
    const fetchBatch = usePlayerBatch();
    const markDone = useMarkDone();
    const markSkip = useMarkSkip();
    const markPlayerOpened = useMarkPlayerOpened();
    const setEntityMarker = useSetEntityMarker();
    const queryClient = useQueryClient();
    const [showPlayerTip, setShowPlayerTip] = useState(false);
    const playerTipRef = useRef<HTMLDivElement>(null);
    const doneButtonRef = useRef<HTMLButtonElement>(null);
    const showAnswerButtonRef = useRef<HTMLButtonElement>(null);

    const currentEntity = session.queue.at(0);
    const answerHidden = isAnswerHidden(session);
    const isMutating = markDone.isPending || markSkip.isPending;
    const progress = getBatchProgress(session);
    const showProgress = session.status === 'playing' || session.status === 'batchComplete';

    function goHome() {
        if (isInternalPath(returnTo)) {
            navigate({ href: returnTo });
            return;
        }
        navigate({ to: scope.type === 'all' ? '/' : '/categories' });
    }

    function loadBatch(shownEntityIds: string[]) {
        setSession((current) => ({ ...current, status: 'loading' }));
        fetchBatch.mutate(
            { scope, shownEntityIds },
            {
                onSuccess: (result) => {
                    setSession((current) => applyBatch(current, result));
                },
                onError: () => {
                    setSession((current) => ({ ...current, status: 'error' }));
                },
            },
        );
    }

    useEffect(() => {
        loadBatch([]);
        // Remount via route key when scope changes.
    }, []);

    useEffect(() => {
        let cancelled = false;

        // Read "Player opened" once per visit. When it is not set yet, show Tip 3, mark it opened in the cache (Tip 2 disappears everywhere
        // in this tab) and record it on the server, so a later visit or another device does not show Tip 3 again.
        queryClient
            .ensureQueryData({ queryKey: queryKeys.stats.library, queryFn: getLibraryStats })
            .then((stats) => {
                if (cancelled || stats.playerOpened) return;

                setShowPlayerTip(true);
                queryClient.setQueryData<LibraryStatsResponse>(queryKeys.stats.library, (old) => old && { ...old, playerOpened: true });
                markPlayerOpened.mutate();
            })
            .catch(() => {
                // A failed stats request means no tip.
            });

        return () => {
            cancelled = true;
        };
    }, [queryClient]);

    function dismissPlayerTip() {
        setShowPlayerTip(false);

        // While the answer is hidden, focus "Show answer" (Done is off then).
        if (answerHidden) {
            showAnswerButtonRef.current?.focus();
            return;
        }
        // Focus Done; while it is disabled (a Done / Skip request is running), focus the element after the tip instead.
        if (isMutating) {
            findNextFocusable(playerTipRef.current)?.focus();
            return;
        }
        doneButtonRef.current?.focus();
    }

    function handleShowAnswer() {
        setSession((current) => showAnswer(current));
    }

    function handleDone() {
        if (!currentEntity || isMutating || answerHidden) {
            return;
        }

        markDone.mutate(
            {
                categoryId: currentEntity.categoryId,
                topicId: currentEntity.topicId,
                entityId: currentEntity.id,
            },
            {
                onSuccess: () => {
                    setSession((current) => advanceAfterAction(current, currentEntity.id, 'done'));
                },
            },
        );
    }

    async function handleMarkerChange(marker: EntityMarker | null) {
        if (!currentEntity) {
            return;
        }

        const { id: entityId, categoryId, topicId } = currentEntity;
        const updated = await setEntityMarker.mutateAsync({ categoryId, topicId, entityId, marker });
        setSession((current) => ({
            ...current,
            queue: current.queue.map((item) => (item.id === entityId ? { ...item, marker: updated.marker } : item)),
        }));
    }

    function handleSkip() {
        if (!currentEntity || isMutating || answerHidden) {
            return;
        }

        markSkip.mutate(
            {
                categoryId: currentEntity.categoryId,
                topicId: currentEntity.topicId,
                entityId: currentEntity.id,
            },
            {
                onSuccess: () => {
                    setSession((current) => advanceAfterAction(current, currentEntity.id, 'skip'));
                },
            },
        );
    }

    useEffect(() => {
        function handleShortcut(event: KeyboardEvent) {
            if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || event.repeat) {
                return;
            }
            if (session.status !== 'playing' || isMutating || isEditableTarget(event.target)) {
                return;
            }

            if (answerHidden) {
                if (event.key === ' ' && !isInsideEnabledControl(event.target)) {
                    event.preventDefault();
                    handleShowAnswer();
                }
                return;
            }

            if (event.key === '1') {
                event.preventDefault();
                handleSkip();
            } else if (event.key === '2') {
                event.preventDefault();
                handleDone();
            }
        }

        window.addEventListener('keydown', handleShortcut);
        return () => window.removeEventListener('keydown', handleShortcut);
    });

    return (
        <PageContainer className='py-8'>
            <div className='mb-6 flex items-center justify-between gap-4'>
                <h1 className='font-heading text-2xl font-medium tracking-tight'>{t('player.title')}</h1>
                <div className='flex items-center gap-3'>
                    <DropsTodayChip />
                    <PlayerTimer goalMinutes={PLAYER_DAILY_GOAL_MINUTES} />
                    <Button type='button' variant='stop' onClick={goHome}>
                        {t('player.stop')}
                    </Button>
                </div>
            </div>

            {showPlayerTip && session.status === 'playing' ? (
                <div className='mb-6' ref={playerTipRef}>
                    <PlayerTip onDismiss={dismissPlayerTip} />
                </div>
            ) : null}

            {showProgress ? (
                <div className='mb-6'>
                    <PlayerProgress progress={progress} />
                </div>
            ) : null}

            {session.status === 'loading' ? (
                <div className='flex items-center justify-center gap-2 py-16 text-muted-foreground'>
                    <Spinner className='size-5' />
                    <p>{t('player.loading')}</p>
                </div>
            ) : null}

            {session.status === 'error' ? (
                <div className='flex flex-col items-start gap-4 py-8'>
                    <p className='text-muted-foreground'>{t('player.loadError')}</p>
                    <Button type='button' onClick={() => loadBatch(session.shownEntityIds)}>
                        {t('player.tryAgain')}
                    </Button>
                </div>
            ) : null}

            {session.status === 'depleted' ? <PlayerDepleted onHome={goHome} /> : null}

            {session.status === 'playing' && currentEntity ? (
                <div className='flex flex-col gap-8'>
                    <PlayerPreview
                        key={currentEntity.id}
                        entity={currentEntity}
                        answerHidden={answerHidden}
                        isHighlighted={showPlayerTip}
                        showAnswerRef={showAnswerButtonRef}
                        onShowAnswer={handleShowAnswer}
                        onMarkerChange={handleMarkerChange}
                    />
                    <PlayerActions
                        disabled={isMutating}
                        locked={answerHidden}
                        answeredToday={currentEntity.answeredToday}
                        isHighlighted={showPlayerTip && !answerHidden}
                        doneButtonRef={doneButtonRef}
                        onDone={handleDone}
                        onSkip={handleSkip}
                    />
                </div>
            ) : null}

            <PlayerBatchCompleteDialog
                open={session.status === 'batchComplete'}
                isLoading={fetchBatch.isPending}
                rememberedCount={session.rememberedInBatch}
                notYetCount={session.completedInBatch - session.rememberedInBatch}
                onNextBatch={() => loadBatch(session.shownEntityIds)}
                onHome={goHome}
            />
        </PageContainer>
    );
};
