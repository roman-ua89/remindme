import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import type { ComponentProps } from 'react';

import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from '@/components/ui/input-group';

type PasswordInputProps = Omit<ComponentProps<'input'>, 'type'>;

export const PasswordInput = (props: PasswordInputProps) => {
    const [isVisible, setIsVisible] = useState(false);

    return (
        <InputGroup>
            <InputGroupInput {...props} type={isVisible ? 'text' : 'password'} />
            <InputGroupAddon align='inline-end'>
                <InputGroupButton
                    size='icon-sm'
                    // A toggle keeps one label; aria-pressed says whether the password is shown.
                    aria-label='Show password'
                    aria-pressed={isVisible}
                    onClick={() => setIsVisible((visible) => !visible)}
                >
                    {isVisible ? <EyeOff /> : <Eye />}
                </InputGroupButton>
            </InputGroupAddon>
        </InputGroup>
    );
};
