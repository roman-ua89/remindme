import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { PLAYER_BATCH_SIZE } from '@/features/player/constants';

type PlayerBatchCompleteDialogProps = {
    open: boolean;
    isLoading?: boolean;
    onNextBatch: () => void;
    onHome: () => void;
};

export const PlayerBatchCompleteDialog = ({ open, isLoading = false, onNextBatch, onHome }: PlayerBatchCompleteDialogProps) => {
    const { t } = useTranslation();

    return (
        <Dialog open={open}>
            <DialogContent showCloseButton={false}>
                <DialogHeader>
                    <DialogTitle className='text-2xl'>{t('player.batchComplete.title')}</DialogTitle>
                    <DialogDescription>{t('player.batchComplete.description', { count: PLAYER_BATCH_SIZE })}</DialogDescription>
                </DialogHeader>
                <DialogFooter>
                    <Button type='button' variant='outline' size='lg' onClick={onHome} disabled={isLoading}>
                        {t('player.goHome')}
                    </Button>
                    <Button type='button' size='lg' onClick={onNextBatch} disabled={isLoading}>
                        {t('player.batchComplete.nextBatch', { count: PLAYER_BATCH_SIZE })}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
