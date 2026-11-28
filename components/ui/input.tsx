import * as React from 'react';
import { TextInput, type TextInputProps, type TextInputInstance } from 'react-native';
import { cn } from '@/lib/utils';

function Input({
  className,
  placeholderClassName,
  ...props
}: TextInputProps & {
  ref?: React.Ref<TextInputInstance>;
}) {
  return (
    <TextInput
      className={cn(
        'min-h-12 rounded-xl border border-input bg-background px-3 py-2 text-body text-foreground focus:border-ring file:border-0 file:bg-transparent file:font-medium placeholder:text-muted-foreground web:flex web:w-full web:ring-offset-background web:focus-visible:outline-none web:focus-visible:ring-2 web:focus-visible:ring-ring web:focus-visible:ring-offset-2',
        props.editable === false && 'opacity-50 web:cursor-not-allowed',
        className
      )}
      placeholderClassName={cn('text-muted-foreground', placeholderClassName)}
      {...props}
    />
  );
}

export { Input };
