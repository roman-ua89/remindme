---
paths:
  - "frontend/src/**/*.tsx"
---

# Frontend components

- Define components as arrow functions: `export const Foo = (props: Props) => { ... }`. Plain helpers in a file may use `function`. `components/ui/` is shadcn source: leave its style alone.
- Navigate from a `<Button>` with `useNavigate()` called in `onClick`. Never use `render={<Link />}` inside a `Button`. Use `<Link>` only for plain text or icon links.
- Delete, remove and clear actions are confirmed with `AlertDialog` from `@/components/ui/alert-dialog`. Put `variant='destructive'` on the trigger and on the action. The description names what is removed. Never use `window.confirm` or a plain `Dialog`.

Navigation:

```tsx
const navigate = useNavigate();

<Button variant='outline' onClick={() => navigate({ to: '/categories' })}>
    {t('topics.backToCategories')}
</Button>
```

Confirmation, as in `features/topics/components/TopicCard.tsx`:

```tsx
<AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
    <AlertDialogTrigger
        render={
            <Button variant='destructive' size='icon' aria-label={t('topics.deleteLabel')}>
                <Trash2Icon />
            </Button>
        }
    />
    <AlertDialogContent>
        <AlertDialogHeader>
            <AlertDialogTitle>{t('topics.deleteTitle')}</AlertDialogTitle>
            <AlertDialogDescription>{t('topics.deleteDescription', { name: topic.name })}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
            <AlertDialogCancel variant='default'>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction variant='destructive' onClick={handleRemove}>
                {t('topics.remove')}
            </AlertDialogAction>
        </AlertDialogFooter>
    </AlertDialogContent>
</AlertDialog>
```
