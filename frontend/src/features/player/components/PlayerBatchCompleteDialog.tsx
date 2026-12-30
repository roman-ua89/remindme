import { useRef } from 'react';
import { ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';

type PlayerBatchCompleteDialogProps = {
    open: boolean;
    isLoading?: boolean;
    rememberedCount: number;
    notYetCount: number;
    onNextBatch: () => void;
    onHome: () => void;
};

export const PlayerBatchCompleteDialog = ({
    open,
    isLoading = false,
    rememberedCount,
    notYetCount,
    onNextBatch,
    onHome,
}: PlayerBatchCompleteDialogProps) => {
    const { t } = useTranslation();
    // Focus Next pack on open: a stray Space (Show answer in the Player) must not press Stop and leave the Player.
    const nextButtonRef = useRef<HTMLButtonElement>(null);

    return (
        <Dialog open={open}>
            <DialogContent showCloseButton={false} initialFocus={nextButtonRef} className='gap-4 px-[30px] py-7 sm:max-w-[440px]'>
                <DialogHeader>
                    <DialogTitle className='text-[26px]'>{t('player.batchComplete.title')}</DialogTitle>
                </DialogHeader>
                <DialogDescription render={<div />} className='flex flex-col gap-4'>
                    <div className='flex gap-2.5'>
                        <div className='flex flex-1 flex-col gap-0.5 rounded-[14px] bg-success p-3.5 text-success-foreground'>
                            <span className='font-heading text-[28px] leading-none font-medium tabular-nums'>{rememberedCount}</span>
                            <span className='text-sm font-semibold'>{t('player.actions.done')}</span>
                        </div>
                        <div className='flex flex-1 flex-col gap-0.5 rounded-[14px] bg-info p-3.5 text-info-foreground'>
                            <span className='font-heading text-[28px] leading-none font-medium tabular-nums'>{notYetCount}</span>
                            <span className='text-sm font-semibold'>{t('player.actions.skip')}</span>
                        </div>
                    </div>
                    {notYetCount > 0 && <p className='text-[15px] leading-[1.55] text-muted-foreground'>{t('player.batchComplete.tomorrow')}</p>}
                </DialogDescription>
                <DialogFooter>
                    <Button type='button' variant='outline' onClick={onHome} disabled={isLoading}>
                        {t('player.batchComplete.stop')}
                    </Button>
                    <Button ref={nextButtonRef} type='button' variant='positive' onClick={onNextBatch} disabled={isLoading}>
                        <ArrowRight />
                        {t('player.batchComplete.next')}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
