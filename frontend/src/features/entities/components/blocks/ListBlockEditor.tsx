import { PlusIcon, XIcon } from 'lucide-react';
import type { Control, FieldPath } from 'react-hook-form';
import { Controller, useFieldArray } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { EntityConstructorFormValues } from '@/features/entities/types';
import { createEmptyListRow } from '@/features/entities/utils/block-factory';

type ListBlockEditorProps = {
    control: Control<EntityConstructorFormValues>;
    name: FieldPath<EntityConstructorFormValues>;
};

export function ListBlockEditor({ control, name }: ListBlockEditorProps) {
    const { t } = useTranslation();
    const rowsPath = `${name}.rows` as 'blocks.0.rows';

    const { fields, append, remove } = useFieldArray({
        control,
        name: rowsPath,
    });

    return (
        <div className='flex flex-col gap-3'>
            {fields.map((field, rowIndex) => (
                <div key={field.id} className='flex items-center gap-2'>
                    <Controller
                        control={control}
                        name={`${rowsPath}.${rowIndex}.leftValue` as 'blocks.0.rows.0.leftValue'}
                        render={({ field: leftField }) => (
                            <Input
                                {...leftField}
                                placeholder={t('entities.listBlock.leftPlaceholder')}
                                aria-label={t('entities.listBlock.leftValueLabel', { row: rowIndex + 1 })}
                            />
                        )}
                    />
                    <Controller
                        control={control}
                        name={`${rowsPath}.${rowIndex}.rightValue` as 'blocks.0.rows.0.rightValue'}
                        render={({ field: rightField }) => (
                            <Input
                                {...rightField}
                                placeholder={t('entities.listBlock.rightPlaceholder')}
                                aria-label={t('entities.listBlock.rightValueLabel', { row: rowIndex + 1 })}
                            />
                        )}
                    />
                    <Button
                        type='button'
                        variant='ghost'
                        size='icon-sm'
                        aria-label={t('entities.listBlock.removeRow')}
                        disabled={fields.length === 1}
                        onClick={() => remove(rowIndex)}
                    >
                        <XIcon />
                    </Button>
                </div>
            ))}

            <Button type='button' variant='outline' size='sm' className='w-fit' onClick={() => append(createEmptyListRow())}>
                <PlusIcon />
                {t('entities.listBlock.addRow')}
            </Button>

            <Controller
                control={control}
                name={`${name}.contentJson.blurRightSideByDefault` as 'blocks.0.contentJson.blurRightSideByDefault'}
                render={({ field }) => (
                    <div className='flex items-center gap-2'>
                        <Checkbox
                            id={`${name}-blur-right`}
                            checked={field.value as boolean}
                            onCheckedChange={(checked) => field.onChange(checked === true)}
                        />
                        <Label htmlFor={`${name}-blur-right`}>{t('entities.listBlock.blurRightByDefault')}</Label>
                    </div>
                )}
            />
        </div>
    );
}
