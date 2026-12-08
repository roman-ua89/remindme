type Props = {
    label: string;
    value: string;
    /** Small line under the value, e.g. a share or a period. */
    hint?: string;
    /** Colour of the hint: `warning` marks something to act on. */
    hintTone?: 'positive' | 'warning';
};

export const AdminOverviewTile = ({ label, value, hint, hintTone = 'positive' }: Props) => (
    <div className='flex flex-col gap-2 rounded-xl border border-border px-4 py-3.5'>
        <span className='text-sm text-muted-foreground'>{label}</span>
        <span className='font-heading text-[28px] leading-none font-medium tabular-nums'>{value}</span>
        {hint ? (
            <span className={hintTone === 'warning' ? 'text-xs font-semibold text-block-image' : 'text-xs font-semibold text-block-list'}>
                {hint}
            </span>
        ) : null}
    </div>
);
