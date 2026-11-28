import * as React from 'react';
import { Text, TextProps, View, ViewProps, type TextInstance, type ViewInstance } from 'react-native';
import { TextClassContext } from '@/components/ui/text';
import { cn } from '@/lib/utils';

function Card({
  className,
  ...props
}: ViewProps & {
  ref?: React.Ref<ViewInstance>;
}) {
  return (
    <View
      className={cn(
        'rounded-2xl border border-border bg-card',
        className
      )}
      {...props}
    />
  );
}

function CardHeader({
  className,
  ...props
}: ViewProps & {
  ref?: React.Ref<ViewInstance>;
}) {
  return <View className={cn('flex flex-col gap-2 p-5', className)} {...props} />;
}

function CardTitle({
  className,
  ...props
}: TextProps & {
  ref?: React.Ref<TextInstance>;
}) {
  return (
    <Text
      role="heading"
      aria-level={3}
      className={cn('text-h3 text-card-foreground', className)}
      {...props}
    />
  );
}

function CardDescription({
  className,
  ...props
}: TextProps & {
  ref?: React.Ref<TextInstance>;
}) {
  return <Text className={cn('text-body text-muted-foreground', className)} {...props} />;
}

function CardContent({
  className,
  ...props
}: ViewProps & {
  ref?: React.Ref<ViewInstance>;
}) {
  return (
    <TextClassContext.Provider value="text-card-foreground">
      <View className={cn('p-5 pt-0', className)} {...props} />
    </TextClassContext.Provider>
  );
}

function CardFooter({
  className,
  ...props
}: ViewProps & {
  ref?: React.Ref<ViewInstance>;
}) {
  return <View className={cn('flex flex-row items-center p-5 pt-0', className)} {...props} />;
}

export { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle };
