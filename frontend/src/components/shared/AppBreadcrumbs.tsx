import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@/components/ui/breadcrumb';

type AppBreadcrumbsProps = {
    /** Without an id (a category or topic that does not exist yet) the name shows as plain text, not a link */
    category?: {
        id?: string;
        name: string;
    };
    topic?: {
        id?: string;
        name: string;
    };
    entity?: {
        id: string;
        name: string;
    };
};

export function AppBreadcrumbs({ category, topic, entity }: AppBreadcrumbsProps) {
    const { t } = useTranslation();

    return (
        <Breadcrumb aria-label={t('shared.breadcrumb.label')}>
            <BreadcrumbList>
                <BreadcrumbItem>
                    <BreadcrumbLink render={<Link to='/' />}>{t('shared.breadcrumb.home')}</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                    {category ? (
                        <BreadcrumbLink render={<Link to='/categories' />}>{t('shared.breadcrumb.categories')}</BreadcrumbLink>
                    ) : (
                        <BreadcrumbPage>{t('shared.breadcrumb.categories')}</BreadcrumbPage>
                    )}
                </BreadcrumbItem>

                {category ? (
                    <>
                        <BreadcrumbSeparator />
                        <BreadcrumbItem>
                            {!topic ? (
                                <BreadcrumbPage>{t('shared.breadcrumb.category', { name: category.name })}</BreadcrumbPage>
                            ) : category.id ? (
                                <BreadcrumbLink render={<Link to='/categories/$categoryId' params={{ categoryId: category.id }} />}>
                                    {t('shared.breadcrumb.category', { name: category.name })}
                                </BreadcrumbLink>
                            ) : (
                                // Not the last crumb and no id yet: plain text, not a page or a link
                                <span>{t('shared.breadcrumb.category', { name: category.name })}</span>
                            )}
                        </BreadcrumbItem>
                    </>
                ) : null}

                {topic && category ? (
                    <>
                        <BreadcrumbSeparator />
                        <BreadcrumbItem>
                            {!entity ? (
                                <BreadcrumbPage>{t('shared.breadcrumb.topic', { name: topic.name })}</BreadcrumbPage>
                            ) : category.id && topic.id ? (
                                <BreadcrumbLink
                                    render={
                                        <Link to='/categories/$categoryId/topics/$topicId' params={{ categoryId: category.id, topicId: topic.id }} />
                                    }
                                >
                                    {t('shared.breadcrumb.topic', { name: topic.name })}
                                </BreadcrumbLink>
                            ) : (
                                // Not the last crumb and no id yet: plain text, not a page or a link
                                <span>{t('shared.breadcrumb.topic', { name: topic.name })}</span>
                            )}
                        </BreadcrumbItem>
                    </>
                ) : null}

                {category && topic && entity ? (
                    <>
                        <BreadcrumbSeparator />
                        <BreadcrumbItem>
                            <BreadcrumbPage className='font-medium truncate max-w-[300px]'>
                                {t('shared.breadcrumb.card', { name: entity.name })}
                            </BreadcrumbPage>
                        </BreadcrumbItem>
                    </>
                ) : null}
            </BreadcrumbList>
        </Breadcrumb>
    );
}
