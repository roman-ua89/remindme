import { useEffect } from 'react';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

import { AppHeader } from '@/components/layout/AppHeader';
import { PageContainer } from '@/components/layout/PageContainer';
import { AppBreadcrumbs } from '@/components/shared/AppBreadcrumbs';
import { ListPagination } from '@/components/shared/ListPagination';
import { AddCategoryPopover } from '@/features/categories/components/AddCategoryPopover';
import { CategoryList } from '@/features/categories/components/CategoryList';
import { EmptyCategoryPrompt } from '@/features/categories/components/EmptyCategoryPrompt';
import { useCategories } from '@/features/categories/queries/use-categories';
import { useDeleteCategory } from '@/features/categories/queries/use-delete-category';
import { GettingStarted } from '@/features/onboarding/components/GettingStarted';
import { useOnboarding } from '@/features/onboarding/hooks/use-onboarding';

export const CategoriesPage = () => {
    const { t } = useTranslation();
    const navigate = useNavigate({ from: '/categories/' });
    const { page: pageParam } = useSearch({ from: '/_app/categories/' });
    const page = pageParam ?? 1;
    const { data, isLoading } = useCategories(page);
    const { mutate: deleteCategory } = useDeleteCategory();
    const { tip } = useOnboarding();

    const categories = data?.items ?? [];
    const totalItems = data?.totalItems ?? 0;
    const totalPages = data?.totalPages ?? 0;

    useEffect(() => {
        if (!data) {
            return;
        }
        if (data.totalPages >= 1 && page > data.totalPages) {
            void navigate({
                search: (prev) => ({ ...prev, page: data.totalPages }),
                replace: true,
            });
        }
    }, [data, navigate, page]);

    function handleDeleteCategory(id: string) {
        deleteCategory(id);
    }

    function handlePageChange(nextPage: number) {
        void navigate({
            search: (prev) => ({
                ...prev,
                page: nextPage === 1 ? undefined : nextPage,
            }),
        });
    }

    const hasCategories = totalItems > 0;

    return (
        <div className='min-h-screen'>
            <AppHeader />

            <PageContainer className='py-8'>
                {isLoading ? (
                    <div className='flex flex-col items-center gap-1 py-12 text-muted-foreground'>{t('categories.loading')}</div>
                ) : hasCategories ? (
                    <div className='flex flex-col gap-6'>
                        <div className='flex items-center justify-between gap-4'>
                            <div className='flex flex-col gap-2'>
                                <AppBreadcrumbs />
                                <h1 className='font-heading text-2xl font-medium tracking-tight'>{t('categories.title')}</h1>
                            </div>
                            <AddCategoryPopover />
                        </div>

                        <GettingStarted page='categories' />

                        <CategoryList categories={categories} onDelete={handleDeleteCategory} highlightFirstPlayable={tip === 2} />

                        <ListPagination page={page} totalPages={totalPages} onPageChange={handlePageChange} />
                    </div>
                ) : (
                    <div className='flex flex-col gap-6'>
                        <div className='flex flex-col gap-2'>
                            <AppBreadcrumbs />
                            <h1 className='font-heading text-2xl font-medium tracking-tight'>{t('categories.title')}</h1>
                        </div>
                        <GettingStarted page='categories' />
                        <EmptyCategoryPrompt isHighlighted={tip === 1} />
                    </div>
                )}
            </PageContainer>
        </div>
    );
};
