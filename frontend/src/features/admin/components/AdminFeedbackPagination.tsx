import { Button } from '@/components/ui/button';
import { getPageWindow } from '@/features/admin/utils/feedback-list';

type AdminFeedbackPaginationProps = {
    page: number;
    totalPages: number;
    onPageChange: (page: number) => void;
};

/** Newer (the previous page, since the list runs newest first), the page numbers, then Older. */
export const AdminFeedbackPagination = ({ page, totalPages, onPageChange }: AdminFeedbackPaginationProps) => (
    <nav aria-label='Feedback pages' className='flex items-center justify-center gap-1.5'>
        <Button variant='outline' size='sm' disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
            Newer
        </Button>
        {getPageWindow(page, totalPages).map((number) => {
            const isCurrent = number === page;
            return (
                <Button
                    key={number}
                    variant={isCurrent ? 'default' : 'outline'}
                    size='icon-sm'
                    aria-label={`Page ${number}`}
                    aria-current={isCurrent ? 'page' : undefined}
                    onClick={() => onPageChange(number)}
                >
                    {number}
                </Button>
            );
        })}
        <Button variant='outline' size='sm' disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>
            Older
        </Button>
    </nav>
);
